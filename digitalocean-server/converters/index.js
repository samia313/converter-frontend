const { spawn } = require('child_process')
const fs = require('fs')
const path = require('path')
const pdfParse = require('pdf-parse')
const settings = require('../config/settings')

let activeConversions = 0
const waiters = []

async function acquireSlot() {
  if (activeConversions < settings.maxConcurrentConversions) {
    activeConversions += 1
    return
  }
  await new Promise((resolve) => waiters.push(resolve))
  activeConversions += 1
}

function releaseSlot() {
  activeConversions = Math.max(0, activeConversions - 1)
  const next = waiters.shift()
  if (next) next()
}

function runCommand(command, args, timeoutMs = settings.conversionTimeout) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    let settled = false
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      if (!settled) {
        settled = true
        const error = new Error(`Conversion timed out after ${timeoutMs}ms`)
        error.code = 'CONVERSION_TIMEOUT'
        reject(error)
      }
    }, timeoutMs)
    child.stdout.on('data', (chunk) => { stdout += chunk.toString() })
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('error', (error) => {
      clearTimeout(timer)
      if (!settled) { settled = true; reject(error) }
    })
    child.on('close', (code, signal) => {
      clearTimeout(timer)
      if (settled) return
      settled = true
      if (code === 0) return resolve({ stdout, stderr })
      const error = new Error(stderr.trim() || `Command exited with code ${code}${signal ? ` (${signal})` : ''}`)
      error.code = code === null ? 'COMMAND_TERMINATED' : 'CONVERSION_FAILED'
      reject(error)
    })
  })
}

async function withConversionSlot(task) {
  await acquireSlot()
  try { return await task() } finally { releaseSlot() }
}

function ensureOutput(outputPath) {
  if (!fs.existsSync(outputPath)) throw new Error(`Converter did not produce expected output: ${path.basename(outputPath)}`)
  const stat = fs.statSync(outputPath)
  if (!stat.isFile() || stat.size === 0) throw new Error(`Converter produced an empty output: ${path.basename(outputPath)}`)
}

async function libreOfficeConvert(inputPath, outputPath, format) {
  return withConversionSlot(async () => {
    const outputDir = path.dirname(outputPath)
    try {
      await runCommand('libreoffice', ['--headless', '--convert-to', format, '--outdir', outputDir, inputPath])
    } catch (error) {
      if (error.code === 'ENOENT') {
        const unavailable = new Error('This conversion requires LibreOffice on the conversion server.')
        unavailable.code = 'LIBREOFFICE_ENGINE_UNAVAILABLE'
        unavailable.status = 503
        throw unavailable
      }
      throw error
    }
    const generated = path.join(outputDir, `${path.basename(inputPath, path.extname(inputPath))}.${format.split(':')[0]}`)
    ensureOutput(generated)
    if (generated !== outputPath) fs.renameSync(generated, outputPath)
    ensureOutput(outputPath)
  })
}

async function pdfToWord(inputPath, outputPath) {
  return withConversionSlot(async () => {
    const outputDir = path.dirname(outputPath)
    const pythonScript = path.join(__dirname, '..', 'engines', 'pdf_to_docx.py')

    // Primary engine: pdf2docx. It reconstructs editable Word structure from
    // PDF layout instead of relying on LibreOffice's PDF/Draw importer.
    try {
      await runCommand('python3', [pythonScript, inputPath, outputPath])
      ensureOutput(outputPath)
      const fd = fs.openSync(outputPath, 'r')
      try {
        const header = Buffer.alloc(2)
        const read = fs.readSync(fd, header, 0, 2, 0)
        if (read !== 2 || header.toString('binary') !== 'PK') {
          const error = new Error('PDF to Word produced an invalid DOCX container')
          error.code = 'INVALID_DOCX_OUTPUT'
          throw error
        }
      } finally { fs.closeSync(fd) }
      return
    } catch (error) {
      if (error.code === 'INVALID_DOCX_OUTPUT') throw error
    }

    const profileDir = path.join(outputDir, '.lo-profile')
    fs.mkdirSync(profileDir, { recursive: true, mode: 0o700 })
    try {
      await runCommand('libreoffice', [
        '--headless', '--nologo', '--nodefault', '--nofirststartwizard', '--nolockcheck',
        `-env:UserInstallation=file://${profileDir}`,
        '--convert-to', 'docx:Office Open XML Text',
        '--outdir', outputDir, inputPath,
      ])
      const generated = path.join(outputDir, `${path.basename(inputPath, path.extname(inputPath))}.docx`)
      ensureOutput(generated)
      if (generated !== outputPath) fs.renameSync(generated, outputPath)
      ensureOutput(outputPath)
    } catch (error) {
      if (error.code === 'ENOENT') {
        const unavailable = new Error('PDF to Word requires the pdf2docx Python engine or LibreOffice on the conversion server.')
        unavailable.code = 'PDF_TO_WORD_ENGINE_UNAVAILABLE'
        unavailable.status = 503
        throw unavailable
      }
      throw error
    } finally {
      fs.rmSync(profileDir, { recursive: true, force: true })
    }
  })
}
const wordToPdf = (inputPath, outputPath) => libreOfficeConvert(inputPath, outputPath, 'pdf:writer_pdf_Export')
async function pdfToExcel(inputPath, outputPath) {
  return withConversionSlot(async () => {
    const pythonScript = path.join(__dirname, '..', 'engines', 'pdf_to_xlsx.py')
    const venvPython = path.join(__dirname, '..', '.venv', 'bin', 'python')
    const pythonCommand = process.env.PDFILIO_PYTHON || (fs.existsSync(venvPython) ? venvPython : 'python3')
    try {
      await runCommand(pythonCommand, [pythonScript, inputPath, outputPath])
      ensureOutput(outputPath)
      const fd = fs.openSync(outputPath, 'r')
      try {
        const header = Buffer.alloc(4)
        const read = fs.readSync(fd, header, 0, 4, 0)
        if (read !== 4 || header.toString('hex') !== '504b0304') {
          const error = new Error('PDF to Excel produced an invalid XLSX workbook')
          error.code = 'INVALID_XLSX_OUTPUT'
          throw error
        }
      } finally { fs.closeSync(fd) }
    } catch (error) {
      if (error.code === 'ENOENT') {
        const unavailable = new Error('PDF to Excel requires Python, PyMuPDF and openpyxl on the conversion server.')
        unavailable.code = 'PDF_TO_EXCEL_ENGINE_UNAVAILABLE'
        unavailable.status = 503
        throw unavailable
      }
      if (error.code === 'INVALID_XLSX_OUTPUT') throw error
      const failed = new Error(error.message || 'Could not extract tables from this PDF. Scanned PDFs may need OCR first.')
      failed.code = 'PDF_TO_EXCEL_EXTRACTION_FAILED'
      failed.status = 422
      throw failed
    }
  })
}

async function pdfToPdfA(inputPath, outputPath) {
  return withConversionSlot(async () => {
    const profiles = [
      process.env.PDFILIO_SRGB_ICC,
      '/usr/share/color/icc/ghostscript/srgb.icc',
      '/usr/share/color/icc/colord/sRGB.icc',
      '/usr/share/ghostscript/iccprofiles/default_rgb.icc',
    ].filter(Boolean)
    const profile = profiles.find((candidate) => fs.existsSync(candidate))
    if (!profile) {
      const unavailable = new Error('PDF/A conversion requires an installed sRGB ICC color profile on the conversion server.')
      unavailable.code = 'PDFA_ICC_PROFILE_UNAVAILABLE'
      unavailable.status = 503
      throw unavailable
    }
    const defPath = `${outputPath}.PDFA_def.ps`
    const escapedProfile = profile.replace(/\\\\/g, '/').replace(/[()]/g, '\\\\const pdfToPowerPoint = (inputPath, outputPath) => libreOfficeConvert(inputPath, outputPath, 'pptx')')
    const definition = `/ICCProfile (${escapedProfile}) def
[/_objdef {icc_PDFA} /type /stream /OBJ pdfmark
[{icc_PDFA} << /N 3 >> /PUT pdfmark
[{icc_PDFA} ICCProfile (r) file /PUT pdfmark
[/_objdef {OutputIntent_PDFA} /type /dict /OBJ pdfmark
[{OutputIntent_PDFA} <<
  /Type /OutputIntent
  /S /GTS_PDFA1
  /DestOutputProfile {icc_PDFA}
  /OutputConditionIdentifier (sRGB)
  /Info (sRGB)
>> /PUT pdfmark
[{Catalog} << /OutputIntents [ {OutputIntent_PDFA} ] >> /PUT pdfmark
`
    fs.writeFileSync(defPath, definition, { mode: 0o600 })
    try {
      await runCommand('gs', [
        '-dPDFA=2', '-dBATCH', '-dNOPAUSE', '-dNOOUTERSAVE',
        '-sDEVICE=pdfwrite', '-sColorConversionStrategy=RGB',
        '-dPDFACompatibilityPolicy=1', `-sOutputFile=${outputPath}`,
        defPath, inputPath,
      ])
      ensureOutput(outputPath)
      const fd = fs.openSync(outputPath, 'r')
      try {
        const header = Buffer.alloc(5)
        const read = fs.readSync(fd, header, 0, 5, 0)
        if (read !== 5 || header.toString('ascii') !== '%PDF-') throw new Error('Ghostscript produced an invalid PDF/A output')
      } finally { fs.closeSync(fd) }
    } catch (error) {
      if (error.code === 'ENOENT') {
        const unavailable = new Error('PDF/A conversion requires Ghostscript on the conversion server.')
        unavailable.code = 'PDFA_ENGINE_UNAVAILABLE'
        unavailable.status = 503
        throw unavailable
      }
      throw error
    } finally { fs.rmSync(defPath, { force: true }) }
  })
}

const pdfToPowerPoint = (inputPath, outputPath) => libreOfficeConvert(inputPath, outputPath, 'pptx')
const powerpointToPdf = (inputPath, outputPath) => libreOfficeConvert(inputPath, outputPath, 'pdf:impress_pdf_Export')
const htmlToPdf = (inputPath, outputPath) => libreOfficeConvert(inputPath, outputPath, 'pdf:writer_pdf_Export')
const excelToPdf = (inputPath, outputPath) => libreOfficeConvert(inputPath, outputPath, 'pdf:calc_pdf_Export')

async function unlockPdf(inputPath, outputPath, password = '') {
  const safePassword = String(password ?? '')
  return withConversionSlot(async () => {
    try {
      await runCommand('qpdf', [`--password=${safePassword}`, '--decrypt', inputPath, outputPath])
    } catch (error) {
      if (error.code === 'ENOENT') {
        const unavailable = new Error('PDF unlocking requires qpdf on the conversion server.')
        unavailable.code = 'UNLOCK_ENGINE_UNAVAILABLE'
        unavailable.status = 503
        throw unavailable
      }
      const denied = new Error('The PDF could not be unlocked. Check the password and make sure you are authorized to remove its protection.')
      denied.code = 'UNLOCK_FAILED'
      denied.status = 422
      throw denied
    }
    ensureOutput(outputPath)
  })
}

async function pdfToPng(inputPath, outputPath) {
  return withConversionSlot(async () => {
    const outputDir = `${outputPath}.pages`
    fs.mkdirSync(outputDir, { recursive: true })
    try {
      try {
        await runCommand('pdftoppm', ['-png', '-r', '150', inputPath, path.join(outputDir, 'page')])
      } catch (error) {
        if (error.code === 'ENOENT') {
          const unavailable = new Error('PDF to PNG conversion requires Poppler (pdftoppm) on the conversion server.')
          unavailable.code = 'PDF_RENDER_ENGINE_UNAVAILABLE'
          unavailable.status = 503
          throw unavailable
        }
        throw error
      }
      const files = fs.readdirSync(outputDir).filter((f) => f.toLowerCase().endsWith('.png')).sort()
      if (!files.length) throw new Error('PDF to PNG produced no output files')
      if (files.length === 1) {
        fs.renameSync(path.join(outputDir, files[0]), outputPath)
        ensureOutput(outputPath)
        return { outputPath, format: 'png' }
      }
      const zipPath = outputPath.replace(/\.png$/i, '.zip')
      try {
        await runCommand('zip', ['-j', zipPath, ...files.map((file) => path.join(outputDir, file))])
      } catch (error) {
        if (error.code === 'ENOENT') {
          const unavailable = new Error('Creating multi-page image downloads requires the zip utility on the conversion server.')
          unavailable.code = 'ZIP_ENGINE_UNAVAILABLE'
          unavailable.status = 503
          throw unavailable
        }
        throw error
      }
      ensureOutput(zipPath)
      return { outputPath: zipPath, format: 'zip' }
    } finally { fs.rmSync(outputDir, { recursive: true, force: true }) }
  })
}

async function pdfToJpg(inputPath, outputPath) {
  return withConversionSlot(async () => {
    const outputDir = `${outputPath}.pages`
    fs.mkdirSync(outputDir, { recursive: true })
    try {
      try {
        await runCommand('pdftoppm', ['-jpeg', '-r', '150', inputPath, path.join(outputDir, 'page')])
      } catch (error) {
        if (error.code === 'ENOENT') {
          const unavailable = new Error('PDF to JPG conversion requires Poppler (pdftoppm) on the conversion server.')
          unavailable.code = 'PDF_RENDER_ENGINE_UNAVAILABLE'
          unavailable.status = 503
          throw unavailable
        }
        throw error
      }
      const files = fs.readdirSync(outputDir).filter((f) => f.toLowerCase().endsWith('.jpg')).sort()
      if (!files.length) throw new Error('PDF to JPG produced no output files')
      if (files.length === 1) {
        fs.renameSync(path.join(outputDir, files[0]), outputPath)
        ensureOutput(outputPath)
        return { outputPath, format: 'jpg' }
      }
      const zipPath = outputPath.replace(/\.jpg$/i, '.zip')
      await runCommand('zip', ['-j', zipPath, ...files.map((file) => path.join(outputDir, file))])
      ensureOutput(zipPath)
      return { outputPath: zipPath, format: 'zip' }
    } finally { fs.rmSync(outputDir, { recursive: true, force: true }) }
  })
}

async function pdfToImages(inputPath, outputDir) {
  return withConversionSlot(async () => {
    fs.mkdirSync(outputDir, { recursive: true })
    try {
      try {
        await runCommand('pdftoppm', [inputPath, path.join(outputDir, 'page'), '-png'])
      } catch (error) {
        if (error.code === 'ENOENT') {
          const unavailable = new Error('PDF to image conversion requires Poppler (pdftoppm) on the conversion server.')
          unavailable.code = 'PDF_RENDER_ENGINE_UNAVAILABLE'
          unavailable.status = 503
          throw unavailable
        }
        throw error
      }
      const files = fs.readdirSync(outputDir).filter((f) => f.endsWith('.png')).sort()
      if (!files.length) throw new Error('PDF to images produced no output files')
      const spacesService = require('../utils/spaces')
      const imageUrls = []
      for (const file of files) {
        const filePath = path.join(outputDir, file)
        imageUrls.push(await spacesService.uploadFile(filePath, `images/${file}`, 'image/png'))
      }
      return imageUrls
    } finally {
      fs.rmSync(outputDir, { recursive: true, force: true })
    }
  })
}

async function compressPdf(inputPath, outputPath, level = 'medium') {
  return withConversionSlot(async () => {
    const presets = {
      low: '/prepress',
      medium: '/ebook',
      high: '/screen',
    }
    const preset = presets[String(level || 'medium').toLowerCase()] || presets.medium
    try {
      await runCommand('gs', [
      '-sDEVICE=pdfwrite',
      '-dCompatibilityLevel=1.4',
      `-dPDFSETTINGS=${preset}`,
      '-dNOPAUSE',
      '-dQUIET',
      '-dBATCH',
      `-sOutputFile=${outputPath}`,
      inputPath,
      ])
    } catch (error) {
      if (error.code === 'ENOENT') {
        const unavailable = new Error('PDF compression requires Ghostscript on the conversion server.')
        unavailable.code = 'COMPRESSION_ENGINE_UNAVAILABLE'
        unavailable.status = 503
        throw unavailable
      }
      throw error
    }
    ensureOutput(outputPath)
  })
}

async function pdfOCR(inputPath, outputPath, language = 'eng') {
  return withConversionSlot(async () => {
    const safeLanguage = String(language || 'eng').trim().replace(/[^a-zA-Z0-9_+.-]/g, '') || 'eng'
    try {
      await runCommand('ocrmypdf', ['--skip-text', '--language', safeLanguage, inputPath, outputPath])
    } catch (error) {
      if (error.code === 'ENOENT') {
        const unavailable = new Error('OCR requires OCRmyPDF on the conversion server.')
        unavailable.code = 'OCR_ENGINE_UNAVAILABLE'
        unavailable.status = 503
        throw unavailable
      }
      throw error
    }
    ensureOutput(outputPath)
    const parsed = await pdfParse(fs.readFileSync(outputPath))
    return parsed.text || ''
  })
}

module.exports = { pdfToPdfA, pdfToWord, wordToPdf, pdfToExcel, pdfToPowerPoint, powerpointToPdf, htmlToPdf, excelToPdf, unlockPdf, pdfToJpg, pdfToPng, pdfToImages, compressPdf, pdfOCR }

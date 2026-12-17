'use client';

import { useEffect, useState } from 'react';
import FileUploader from '@/components/file-uploader';
import { Download } from 'lucide-react';

const POLL_INTERVAL_MS = 1500;
const MAX_WAIT_MS = 5 * 60 * 1000;

export default function PDFToExcelTool() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [progressText, setProgressText] = useState('');

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const handleConvert = async () => {
    if (!selectedFile || isProcessing) return;

    setIsProcessing(true);
    setIsComplete(false);
    setError(null);
    setProgressText('Uploading your PDF...');
    setDownloadUrl(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const submitResponse = await fetch('/api/convert/pdf-to-excel', {
        method: 'POST',
        body: formData,
      });
      const submitData = await submitResponse.json().catch(() => null);

      if (!submitResponse.ok || !submitData?.success || !submitData?.accessToken) {
        throw new Error(submitData?.error || 'Could not submit PDF to Excel conversion');
      }

      const token = submitData.accessToken as string;
      const startedAt = Date.now();

      while (Date.now() - startedAt < MAX_WAIT_MS) {
        setProgressText('Converting PDF tables to Excel...');
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));

        const statusResponse = await fetch('/api/convert/pdf-to-excel/status', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const statusData = await statusResponse.json().catch(() => null);

        if (!statusResponse.ok || !statusData?.success) {
          throw new Error(statusData?.error || 'Could not check conversion progress');
        }

        if (statusData.state === 'failed') {
          throw new Error(statusData.error || 'PDF to Excel conversion failed');
        }

        if (statusData.state === 'completed') {
          setProgressText('Preparing your Excel file...');

          const downloadResponse = await fetch('/api/convert/pdf-to-excel/download', {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
          });

          if (!downloadResponse.ok) {
            const downloadData = await downloadResponse.json().catch(() => null);
            throw new Error(downloadData?.error || 'Could not download the Excel file');
          }

          const blob = await downloadResponse.blob();
          if (!blob.size) throw new Error('The converted Excel file is empty');

          setDownloadUrl(URL.createObjectURL(blob));
          setIsComplete(true);
          setProgressText('Conversion completed successfully.');
          setIsProcessing(false);
          return;
        }
      }

      throw new Error('Conversion is taking too long. Please try again.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF to Excel conversion failed');
      setProgressText('');
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!downloadUrl || !selectedFile) return;

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = selectedFile.name.replace(/\\.pdf$/i, '') + '.xlsx';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleReset = () => {
    setSelectedFile(null);
    setIsComplete(false);
    setError(null);
    setProgressText('');
    setDownloadUrl(null);
  };

  return (
    <section className="min-h-screen bg-gradient-to-b from-green-50 to-white py-12 md:py-20">
      <div className="container mx-auto max-w-2xl px-4">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl">PDF to Excel</h2>
          <p className="text-lg text-gray-600">Convert PDF tables to Excel spreadsheets</p>
        </div>

        <div className="rounded-2xl bg-white p-8 shadow-lg">
          <FileUploader
            accept=".pdf"
            onFileSelected={(files) => {
              setSelectedFile(files[0] || null);
              setError(null);
              setIsComplete(false);
              setDownloadUrl(null);
              setProgressText('');
            }}
            maxSize={50}
          />

          {error && (
            <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-700" role="alert">{error}</p>
            </div>
          )}

          {progressText && (
            <p className="mt-4 text-center text-sm text-gray-600" aria-live="polite">
              {progressText}
            </p>
          )}

          {!isComplete ? (
            <button
              onClick={handleConvert}
              disabled={!selectedFile || isProcessing}
              className="mt-6 w-full rounded-lg bg-green-600 px-6 py-3 font-semibold text-white transition hover:bg-green-700 disabled:bg-gray-400"
            >
              {isProcessing ? 'Converting...' : 'Convert to Excel'}
            </button>
          ) : (
            <div className="mt-6 text-center">
              <p className="mb-4 font-semibold text-green-600">Conversion completed!</p>
              <div className="flex flex-wrap justify-center gap-4">
                <button
                  onClick={handleDownload}
                  className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-8 py-3 font-semibold text-white hover:bg-green-700"
                >
                  <Download className="h-5 w-5" />
                  Download Excel
                </button>
                <button
                  onClick={handleReset}
                  className="rounded-lg bg-gray-200 px-8 py-3 font-semibold text-gray-900 hover:bg-gray-300"
                >
                  Convert Another
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

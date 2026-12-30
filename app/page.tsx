'use client';

import { useState } from 'react';
import Navbar from '@/components/navbar';
import HomePage from '@/components/home-page';
import ToolRouter from '@/components/tool-router';

export default function Home() {
  const [selectedTool, setSelectedTool] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-white">
      <Navbar onSelectTool={setSelectedTool} />
      <main>
        {selectedTool ? (
          <section className="py-12 px-4 sm:px-6 lg:px-8">
            <ToolRouter toolId={selectedTool} onBack={() => setSelectedTool(null)} />
          </section>
        ) : (
          <HomePage onSelectTool={setSelectedTool} />
        )}
      </main>
    </div>
  );
}

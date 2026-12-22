import React, { useState } from 'react';
import { Download, FileText, FileUp, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import type { VaultDocument } from '../types/maha';
import { getTodayISO } from '../utils/healthLogic';
import { compressImageToBase64 } from '../services/firebaseClient';
import { saveDocumentBlobToIndexedDb } from '../utils/indexedDbDocs';

const DOC_CATEGORIES: VaultDocument['category'][] = [
  'Medical Report',
  'Prescription',
  'Insurance',
  'Discharge Summary',
  'Identity',
  'Warranty',
  'Other',
];

export const DocumentsModule: React.FC = () => {
  const { userData, addDocument, deleteDocument } = useMaha();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<VaultDocument['category']>('Medical Report');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<{
    fileName: string;
    fileType: string;
    fileSizeKb: number;
    dataUrl: string;
  } | null>(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');

  if (!userData) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/')) {
      const compressed = await compressImageToBase64(file, 640, 0.76);
      setSelectedFile({
        fileName: file.name,
        fileType: 'image/jpeg',
        fileSizeKb: Math.max(1, Math.round((compressed.length * 0.75) / 1024)),
        dataUrl: compressed,
      });
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedFile({
        fileName: file.name,
        fileType: file.type || 'application/pdf',
        fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
        dataUrl: String(reader.result || ''),
      });
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
    };
    reader.readAsDataURL(file);
  };

  const filtered = userData.documents.filter((doc) => {
    if (catFilter !== 'All' && doc.category !== catFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      doc.title.toLowerCase().includes(q) ||
      doc.fileName.toLowerCase().includes(q) ||
      (doc.notes || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="maha-card p-4 flex items-start gap-3 text-xs text-[var(--maha-text-muted)]">
        <ShieldCheck className="w-5 h-5 text-[var(--deity-accent)] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[var(--maha-text)]">Spark Plan Private Vault (Zero Firebase Storage):</strong> PDFs and medical reports are stored privately inside your browser&rsquo;s IndexedDB (<code className="font-mono-num">maha_documents_db</code>), while compressed photo thumbnails &amp; summaries sync safely in Firestore.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!title.trim()) return;
            const fileName = selectedFile?.fileName || `${title.trim().replace(/\s+/g, '_')}.pdf`;
            if (selectedFile?.dataUrl) {
              await saveDocumentBlobToIndexedDb({
                id: `idb_${Date.now()}`,
                fileName,
                mimeType: selectedFile.fileType,
                sizeBytes: selectedFile.fileSizeKb * 1024,
                dataUrl: selectedFile.dataUrl,
                savedAt: new Date().toISOString(),
              });
            }
            addDocument({
              title: title.trim(),
              category,
              date: getTodayISO(),
              fileName,
              fileType: selectedFile?.fileType || 'application/pdf',
              fileSizeKb: selectedFile?.fileSizeKb || 120,
              dataUrl: selectedFile?.fileType.startsWith('image/') ? selectedFile.dataUrl : undefined,
              notes: notes.trim() || undefined,
            });
            setTitle('');
            setNotes('');
            setSelectedFile(null);
          }}
          className="lg:col-span-4 maha-card p-5 space-y-3 h-fit"
        >
          <div className="flex items-center gap-2">
            <FileUp className="w-5 h-5 text-[var(--deity-accent)]" />
            <h2 className="font-display text-lg font-semibold">Upload Private Document</h2>
          </div>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document title *"
            className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as VaultDocument['category'])}
            className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
          >
            {DOC_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <input
            type="file"
            accept=".pdf,image/*"
            onChange={handleFile}
            className="w-full text-xs text-[var(--maha-text-muted)]"
          />

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (policy number, hospital, etc.)"
            className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl text-white text-sm font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--deity-accent)' }}
          >
            Save to Vault
          </button>
        </form>

        <section className="lg:col-span-8 maha-card p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[var(--maha-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search documents..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
              />
            </div>
            <select
              aria-label="Filter document category"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
            >
              <option value="All">All Categories</option>
              {DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <ul className="divide-y divide-[var(--maha-border)]">
            {filtered.map((doc) => (
              <li key={doc.id} className="py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <FileText className="w-5 h-5 text-[var(--deity-accent)] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{doc.title}</p>
                    <p className="text-xs text-[var(--maha-text-muted)]">
                      {doc.category} · {doc.fileName} · <span className="font-mono-num">{doc.fileSizeKb} KB</span> ·{' '}
                      {doc.date}
                    </p>
                    {doc.notes && <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">{doc.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {doc.dataUrl && (
                    <a
                      href={doc.dataUrl}
                      download={doc.fileName}
                      aria-label={`Download ${doc.title}`}
                      className="p-2 rounded-lg hover:bg-[var(--maha-surface-alt)] text-[var(--deity-accent)]"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    aria-label={`Delete ${doc.title}`}
                    onClick={() => deleteDocument(doc.id)}
                    className="p-2 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};

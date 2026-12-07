import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useMe } from '../hooks/useMe';
import { BackHeader, LoadingState, ErrorState, EmptyState, PrimaryButton } from '../components/Common';
import type { VenueData, VenuePin, Person } from '../types';

async function renderFirstPdfPageToPng(file: File): Promise<Blob> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.mjs',
    import.meta.url,
  ).toString();
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const page = await doc.getPage(1);
  const viewport = page.getViewport({ scale: 2000 / page.getViewport({ scale: 1 }).width });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext('2d')!;
  await page.render({ canvasContext: ctx, viewport }).promise;
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
}

export function Venue() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const venue = useQuery({ queryKey: ['venue'], queryFn: () => api.get<VenueData | null>('/venue') });
  const people = useQuery({ queryKey: ['people'], queryFn: () => api.get<Person[]>('/people') });

  const [editing, setEditing] = useState(false);
  const [styleMode, setStyleMode] = useState<'original' | 'app'>('app');
  const [selectedPin, setSelectedPin] = useState<VenuePin | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const original = file;
      let rendered: Blob;
      if (file.type === 'application/pdf') {
        rendered = await renderFirstPdfPageToPng(file);
      } else {
        rendered = file;
      }
      const form = new FormData();
      form.append('original', original);
      form.append('rendered', rendered, 'rendered.png');
      const res = await fetch('/api/venue/upload', { method: 'POST', body: form, credentials: 'include' });
      if (!res.ok) throw new Error('Upload failed');
      await qc.invalidateQueries({ queryKey: ['venue'] });
    } catch (err) {
      setUploadError('Could not upload that file. Use a PDF, PNG, JPEG or WebP under 15 MB.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  if (venue.isLoading) return <LoadingState />;
  if (venue.isError) return <ErrorState message="Couldn't load the venue." />;

  if (!venue.data) {
    return (
      <div className="pb-8">
        <BackHeader title="Venue" />
        <div className="px-5">
          {me?.member.isAdmin ? (
            <>
              <EmptyState title="No floor plan yet" body="Upload a PDF, PNG, JPEG or WebP to get started." />
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={handleUpload}
                className="hidden"
                id="venue-upload"
              />
              <label htmlFor="venue-upload">
                <PrimaryButton onClick={() => fileRef.current?.click()} disabled={uploading}>
                  {uploading ? 'Uploading…' : 'Upload floor plan'}
                </PrimaryButton>
              </label>
              {uploadError && <p className="text-sm text-red-700 mt-3">{uploadError}</p>}
            </>
          ) : (
            <EmptyState title="No floor plan yet" body="The couple hasn't uploaded one yet." />
          )}
        </div>
      </div>
    );
  }

  if (editing) {
    return (
      <VenueEditor
        venue={venue.data}
        people={people.data ?? []}
        onDone={() => setEditing(false)}
      />
    );
  }

  const useFilter = styleMode === 'app' && !venue.data.vectorSvg;

  return (
    <div className="pb-8">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h1 className="font-display text-[32px]">Venue</h1>
        {me?.member.isAdmin && (
          <button onClick={() => setEditing(true)} className="text-accent font-semibold text-sm min-h-[44px]">
            Edit layout
          </button>
        )}
      </div>
      <div className="px-5">
        {me?.member.isAdmin && (
          <div className="flex bg-segment rounded-pill p-1 mb-4 w-fit">
            <button
              onClick={() => setStyleMode('original')}
              className={`h-9 px-4 rounded-pill text-sm font-medium ${styleMode === 'original' ? 'bg-surface shadow-sm' : 'text-muted'}`}
            >
              Original
            </button>
            <button
              onClick={() => setStyleMode('app')}
              className={`h-9 px-4 rounded-pill text-sm font-medium ${styleMode === 'app' ? 'bg-surface shadow-sm' : 'text-muted'}`}
            >
              App style
            </button>
          </div>
        )}
        <p className="text-sm text-muted mb-4">Tap a pin for details.</p>

        <div className="relative rounded-card border border-line overflow-hidden mb-4 bg-surface">
          {venue.data.vectorSvg && styleMode === 'app' ? (
            <div
              className="w-full aspect-[4/3] text-accent"
              dangerouslySetInnerHTML={{ __html: venue.data.vectorSvg }}
            />
          ) : (
            <img
              src={venue.data.imageUrl}
              alt="Venue floor plan"
              className="w-full aspect-[4/3] object-contain"
              style={useFilter ? { filter: 'grayscale(1) contrast(1.1) sepia(1) hue-rotate(130deg) saturate(2)' } : undefined}
            />
          )}
          {venue.data.pins.map((pin) => (
            <button
              key={pin.id}
              onClick={() => setSelectedPin(pin)}
              aria-label={`Pin ${pin.number}: ${pin.name}`}
              className="absolute w-8 h-8 -ml-4 -mt-4 rounded-full bg-accent text-white text-sm font-semibold flex items-center justify-center border-2 border-white shadow"
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
            >
              {pin.number}
            </button>
          ))}
        </div>

        {selectedPin && (
          <div className="bg-surface border border-line rounded-card p-4">
            <p className="font-semibold mb-1">{selectedPin.name}</p>
            {selectedPin.note && <p className="text-sm text-ink-2 mb-1">{selectedPin.note}</p>}
            {selectedPin.leadMemberId && (
              <p className="text-sm text-muted">
                In charge: {people.data?.find((p) => p.id === selectedPin.leadMemberId)?.displayName}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function VenueEditor({
  venue,
  people,
  onDone,
}: {
  venue: VenueData;
  people: Person[];
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const [pins, setPins] = useState<VenuePin[]>(venue.pins.map((p) => ({ ...p })));
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);

  const activePin = pins.find((p) => p.id === activePinId) ?? null;

  function coordsFromEvent(e: React.PointerEvent | React.MouseEvent): { x: number; y: number } {
    const rect = imgRef.current!.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    return { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) };
  }

  function handleTapAdd(e: React.MouseEvent) {
    if (dragging) return;
    const { x, y } = coordsFromEvent(e);
    const nextNumber = (pins.reduce((max, p) => Math.max(max, p.number), 0) || 0) + 1;
    const id = `new-${Date.now()}`;
    const pin: VenuePin = { id, number: nextNumber, x, y, name: `Pin ${nextNumber}`, note: '', leadMemberId: null };
    setPins((prev) => [...prev, pin]);
    setActivePinId(id);
  }

  function updatePin(id: string, patch: Partial<VenuePin>) {
    setPins((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }
  function deletePin(id: string) {
    setPins((prev) => prev.filter((p) => p.id !== id));
    setActivePinId(null);
  }

  async function save() {
    setSaving(true);
    try {
      await api.put('/venue/pins', {
        pins: pins.map((p) => ({
          number: p.number,
          x: p.x,
          y: p.y,
          name: p.name,
          note: p.note,
          leadMemberId: p.leadMemberId,
        })),
      });
      await qc.invalidateQueries({ queryKey: ['venue'] });
      onDone();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pb-8">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <button onClick={onDone} className="text-muted min-h-[44px]">
          Cancel
        </button>
        <h1 className="font-semibold">Edit layout</h1>
        <button onClick={save} disabled={saving} className="text-accent font-semibold min-h-[44px]">
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
      <div className="px-5">
        <p className="text-sm text-muted mb-4">Tap the plan to add a pin. Drag a pin to move it.</p>
        <div
          ref={imgRef}
          onClick={handleTapAdd}
          className="relative rounded-card border border-line overflow-hidden mb-4 bg-surface select-none"
        >
          <img src={venue.imageUrl} alt="Venue floor plan" className="w-full aspect-[4/3] object-contain pointer-events-none" />
          {pins.map((pin) => (
            <button
              key={pin.id}
              onPointerDown={(e) => {
                e.stopPropagation();
                setDragging(pin.id);
              }}
              onPointerMove={(e) => {
                if (dragging === pin.id) {
                  const { x, y } = coordsFromEvent(e);
                  updatePin(pin.id, { x, y });
                }
              }}
              onPointerUp={() => setDragging(null)}
              onClick={(e) => {
                e.stopPropagation();
                if (!dragging) setActivePinId(pin.id);
              }}
              aria-label={`Edit pin ${pin.number}: ${pin.name}`}
              className="absolute w-8 h-8 -ml-4 -mt-4 rounded-full bg-accent text-white text-sm font-semibold flex items-center justify-center border-2 border-white shadow touch-none"
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
            >
              {pin.number}
            </button>
          ))}
        </div>

        {activePin && (
          <div className="bg-surface border border-line rounded-card p-4">
            <label htmlFor="pin-name" className="text-sm font-medium mb-2 block">Name</label>
            <input
              id="pin-name"
              className="w-full h-[48px] rounded-card border border-line-strong px-3 mb-3"
              value={activePin.name}
              onChange={(e) => updatePin(activePin.id, { name: e.target.value })}
            />
            <label htmlFor="pin-note" className="text-sm font-medium mb-2 block">Note</label>
            <input
              id="pin-note"
              className="w-full h-[48px] rounded-card border border-line-strong px-3 mb-3"
              value={activePin.note}
              onChange={(e) => updatePin(activePin.id, { note: e.target.value })}
            />
            <label htmlFor="pin-lead" className="text-sm font-medium mb-2 block">Person in charge</label>
            <select
              id="pin-lead"
              className="w-full h-[48px] rounded-card border border-line-strong px-3 mb-4"
              value={activePin.leadMemberId ?? ''}
              onChange={(e) => updatePin(activePin.id, { leadMemberId: e.target.value || null })}
            >
              <option value="">None</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayName}
                </option>
              ))}
            </select>
            <button onClick={() => deletePin(activePin.id)} className="text-sm text-red-700 min-h-[44px]">
              Delete pin
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

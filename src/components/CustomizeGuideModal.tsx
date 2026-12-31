import { Download, X } from 'lucide-react';

interface CustomizeGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function CustomizeGuideModal({ open, onClose }: CustomizeGuideModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070816]/82 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#F4C97A]/32 bg-[#140D26] p-6 text-[#FBF3E4] shadow-[0_24px_70px_rgba(0,0,0,0.75)] animate-fade-in-up">
        <div className="flex items-start justify-between gap-4 border-b border-[#F4C97A]/18 pb-4">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#FFE3A8]">
              Personalize This Gift
            </h2>
            <p className="mt-1 text-xs text-[#FBF3E4]/65">
              Quick guide for replacing photos &amp; editing messages
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#FBF3E4]/70 hover:bg-white/10 hover:text-[#FBF3E4] cursor-pointer"
            aria-label="Close guide"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#FBF3E4]/85">
          <div>
            <h3 className="font-semibold text-[#F4C97A]">1. Replace Polaroid Photos Instantly</h3>
            <p className="mt-1 text-[#FBF3E4]/75">
              Open the <strong className="text-[#FBF3E4]">Memories</strong> section, then click{' '}
              <strong className="text-[#FBF3E4]">Add Photo</strong> or click any Polaroid
              and choose <strong className="text-[#FBF3E4]">Replace Photo</strong> to upload real
              photos of Emaan and Shehar straight from your device. Uploaded photos save locally in
              this browser.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#F4C97A]">2. Update Default Photos &amp; Letter in Code</h3>
            <p className="mt-1 text-[#FBF3E4]/75">
              Open <code className="rounded bg-[#261640] px-1.5 py-0.5 text-xs text-[#FFE3A8]">src/config/defaults.ts</code>{' '}
              to permanently swap the default Polaroid image URLs, captions, letter paragraphs,
              chat seed messages, names, or countdown date.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#F4C97A]">3. Keyboard &amp; Camera Shortcuts</h3>
            <p className="mt-1 text-[#FBF3E4]/75">
              Drag anywhere to orbit the floating island, scroll or pinch to zoom, use the bottom-left
              joystick (or <code className="rounded bg-[#261640] px-1.5 py-0.5 text-xs text-[#FFE3A8]">WASD</code> / Arrow keys)
              to walk around as Emaan or Shehar, and press{' '}
              <code className="rounded bg-[#261640] px-1.5 py-0.5 text-xs text-[#FFE3A8]">H</code> to
              hide/show the bottom menu.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <a
            href={`${import.meta.env.BASE_URL}emaan-shehar-2027-code.zip`}
            download="emaan-shehar-2027-code.zip"
            className="inline-flex items-center gap-2 rounded-xl border border-[#F4C97A]/40 bg-[#1F153B] px-4 py-2.5 text-sm font-medium text-[#FFE3A8] hover:bg-[#2F1E57] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Download Code (.zip)</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#6B122C] px-5 py-2.5 text-sm font-medium text-[#FFE3A8] hover:bg-[#8E1B3A] cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}

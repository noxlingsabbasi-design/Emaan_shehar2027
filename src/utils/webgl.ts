export interface WebGLSupportInfo {
  available: boolean;
  version: 2 | 1 | 0;
  isSoftwareGl: boolean;
  isMobile: boolean;
}

export function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua);
}

/**
 * Safely detects WebGL2 or WebGL1 support before instantiating Three.js.
 * Designed to avoid false positives and crashes on Android mobile browsers & WebViews.
 */
export function detectWebGLSupport(): WebGLSupportInfo {
  const isMobile = isMobileBrowser();
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return { available: false, version: 0, isSoftwareGl: false, isMobile };
  }

  const hasWebGLCtx =
    typeof window.WebGLRenderingContext !== 'undefined' ||
    typeof window.WebGL2RenderingContext !== 'undefined';

  if (!hasWebGLCtx) {
    return { available: false, version: 0, isSoftwareGl: false, isMobile };
  }

  const candidates: Array<{ name: 'webgl2' | 'webgl' | 'experimental-webgl'; version: 2 | 1 }> = [
    { name: 'webgl2', version: 2 },
    { name: 'webgl', version: 1 },
    { name: 'experimental-webgl', version: 1 },
  ];

  for (const candidate of candidates) {
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      gl = canvas.getContext(candidate.name, {
        alpha: false,
        antialias: false,
        depth: true,
        stencil: false,
        failIfMajorPerformanceCaveat: false,
        powerPreference: 'default',
      }) as WebGLRenderingContext | WebGL2RenderingContext | null;

      if (!gl || gl.isContextLost()) {
        continue;
      }

      // Confirm basic driver parameter queries succeed (catches broken Android drivers)
      const versionStr = gl.getParameter(gl.VERSION);
      if (!versionStr) {
        continue;
      }

      let gpu = '';
      try {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        gpu = String(gl.getParameter(param) || '');
      } catch {
        gpu = '';
      }

      const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);

      // Immediately release the temporary probe context
      try {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        // ignore
      }

      return {
        available: true,
        version: candidate.version,
        isSoftwareGl,
        isMobile,
      };
    } catch {
      try {
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        // ignore
      }
    }
  }

  return { available: false, version: 0, isSoftwareGl: false, isMobile };
}

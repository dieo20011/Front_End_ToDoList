import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-three-circle-spin',
  standalone: true,
  template: `
    <div class="overlay-layer" role="status" aria-live="polite" aria-label="Loading, please wait">
      <div class="loader-card">
        <div class="loader-art" aria-hidden="true">
          <span class="orbit"></span><span class="sparkle sparkle-one">&#10022;</span><span class="sparkle sparkle-two">&#10022;</span>
          <span class="gift"><svg viewBox="-20 -20 40 40" width="35" aria-hidden="true">
      <ellipse cy="-9" rx="7" ry="10" fill="#ca3037" transform="rotate(0)"/>
      <ellipse cy="-9" rx="7" ry="10" fill="#ca3037" transform="rotate(72)"/>
      <ellipse cy="-9" rx="7" ry="10" fill="#ca3037" transform="rotate(144)"/>
      <ellipse cy="-9" rx="7" ry="10" fill="#ca3037" transform="rotate(216)"/>
      <ellipse cy="-9" rx="7" ry="10" fill="#ca3037" transform="rotate(288)"/>
      <circle r="5" fill="#ffce6a"/>
    </svg></span>
        </div>
        <strong>Just a moment</strong>
        <span class="message">Loading<span class="dots"><i></i><i></i><i></i></span></span>
      </div>
    </div>
  `,
  styles: [`
    .overlay-layer { position:fixed; inset:0; z-index:9000; display:grid; place-items:center; padding:20px; background:rgba(12,32,25,.48); backdrop-filter:blur(4px); -webkit-backdrop-filter:blur(4px); }
    .loader-card { width:210px; max-width:100%; padding:25px 22px 23px; border:1px solid rgba(255,255,255,.7); border-radius:22px; text-align:center; color:#502529; background:#fffdf8; box-shadow:0 20px 60px rgba(8,28,19,.24); font-family:system-ui,-apple-system,'Segoe UI',sans-serif; }
    .loader-art { position:relative; width:88px; height:88px; margin:0 auto 12px; display:grid; place-items:center; }
    .orbit { position:absolute; inset:1px; border:2px solid #f4e5d9; border-top-color:#af4b41; border-right-color:#d9b77b; border-radius:50%; animation:spin 1.3s linear infinite; }
    .gift { position:relative; display:block; width:36px; height:36px; animation:bob 1.4s ease-in-out infinite; }
    .sparkle { position:absolute; color:#d8b579; font-size:15px; animation:twinkle 1.5s ease-in-out infinite; }.sparkle-one { right:3px; top:5px; }.sparkle-two { left:1px; bottom:12px; font-size:11px; animation-delay:.5s; }
    strong { display:block; font-size:15px; font-weight:700; }.message { display:block; margin-top:6px; color:#84938a; font-size:12px; }.dots { display:inline-flex; gap:3px; margin-left:4px; vertical-align:middle; }.dots i { width:3px; height:3px; border-radius:50%; background:#ad685a; animation:twinkle 1s ease-in-out infinite; }.dots i:nth-child(2) { animation-delay:.2s; }.dots i:nth-child(3) { animation-delay:.4s; }
    @keyframes spin { to { transform:rotate(360deg); } } @keyframes bob { 50% { transform:translateY(-4px); } } @keyframes twinkle { 50% { opacity:.3; transform:scale(.8); } }
    @media (prefers-reduced-motion:reduce) { .orbit,.gift,.sparkle,.dots i { animation:none; } }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThreeCircleSpinComponent {}

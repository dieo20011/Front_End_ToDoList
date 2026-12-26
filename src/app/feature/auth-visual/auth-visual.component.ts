import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild } from '@angular/core';

@Component({
  selector: 'app-auth-visual',
  template: '<canvas #sky></canvas>',
  styles: [`
    :host { position:fixed; inset:0; pointer-events:none; z-index:-1;
      background:url('/assets/spring-sky.svg') center / 100% 100% no-repeat }
    canvas {display:block;width:100%;height:100%}
    @media(max-width:850px) {
      :host {background:none}
      :host::before {content:'';position:absolute;inset:0 0 auto;height:165px;
        background:url('/assets/spring-sky.svg') right top / 820px 456px no-repeat;
        mask-image:linear-gradient(black 75%,transparent)}
      :host::after {content:'';position:absolute;inset:auto 0 0;height:30vh;z-index:-1;
        background:url('/assets/spring-sky.svg') center bottom / max(100%, 920px) auto no-repeat}
    }
  `]
})
export class AuthVisualComponent implements AfterViewInit, OnDestroy {
  @ViewChild('sky') sky!: ElementRef<HTMLCanvasElement>;
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private disposed = false;
  private cleanup?: () => void;

  constructor(private zone: NgZone) {}

  ngAfterViewInit() {
    this.zone.runOutsideAngular(() => {
      this.reduced.addEventListener('change', this.sync);
      this.sync();
    });
  }

  ngOnDestroy() {
    this.disposed = true;
    this.reduced.removeEventListener('change', this.sync);
    this.cleanup?.();
  }

  private sync = async () => {
    const canvas = this.sky.nativeElement;
    canvas.hidden = this.reduced.matches;
    if (this.reduced.matches) {
      this.cleanup?.();
      this.cleanup = undefined;
      return;
    }

    const THREE = await import('three').catch(() => null);
    if (!THREE || this.disposed || this.reduced.matches || this.cleanup) return;
    const context = canvas.getContext('webgl2', { alpha:true, antialias:true, powerPreference:'low-power' });
    if (!context) return;
    const renderer = new THREE.WebGLRenderer({ canvas, context, alpha:true });
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 1, 1, 0, .1, 100);
    camera.position.z = 50;

    const shape = new THREE.Shape();
    shape.moveTo(0, -1);
    shape.bezierCurveTo(-1.3, .1, -.65, 1.45, 0, .72);
    shape.bezierCurveTo(.65, 1.45, 1.3, .1, 0, -1);
    const petal = new THREE.ShapeGeometry(shape, 7);
    const vertices = petal.attributes['position'];
    for (let i = 0; i < vertices.count; i++) {
      vertices.setZ(i, vertices.getX(i) ** 2 * .48);
    }
    petal.computeVertexNormals();
    const material = new THREE.MeshLambertMaterial({ side:THREE.DoubleSide });
    const flowers = new THREE.InstancedMesh(petal, material, 78);
    flowers.frustumCulled = false;
    scene.add(flowers, new THREE.AmbientLight(0xfff4ec, 2.4));
    const light = new THREE.DirectionalLight(0xffecd9, 1.6);
    light.position.set(3, 4, 5);
    scene.add(light);

    const flakes = Array.from({ length:78 }, (_, i) => {
      flowers.setColorAt(i, new THREE.Color([0xffabbf, 0xffd7cd, 0xff8298][i % 3]));
      return { x:Math.random(), y:Math.random(), speed:34 + Math.random()*56,
        phase:Math.random()*6.28, size:4 + Math.random()*7 };
    });
    let width = 0, height = 0;
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      camera.right = width;
      camera.top = height;
      camera.updateProjectionMatrix();
      flowers.count = width < 850 ? 28 : 78;
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const model = new THREE.Object3D();
    let last = 0, elapsed = 0, frame = 0;
    const draw = (time:number) => {
      frame = requestAnimationFrame(draw);
      if (time-last < 32) return;
      elapsed += Math.min(time-last, 80)/1000;
      last = time;
      for (let i = 0; i < flowers.count; i++) {
        const { x, y, speed, phase, size } = flakes[i];
        const angle = elapsed + phase;
        const fall = (y*(height+44) + elapsed*speed) % (height+44);
        model.position.set(width*x + Math.sin(angle)*38, height+22-fall, size);
        model.rotation.set(Math.sin(angle*1.5), angle*1.4, phase + elapsed*.8);
        model.scale.setScalar(size);
        model.updateMatrix();
        flowers.setMatrixAt(i, model.matrix);
      }
      flowers.instanceMatrix.needsUpdate = true;
      renderer.render(scene,camera);
    };
    const visibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(draw);
    };
    document.addEventListener('visibilitychange',visibility);
    visibility();
    this.cleanup = () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',visibility);
      observer.disconnect();
      renderer.clear();
      flowers.dispose();
      petal.dispose();
      material.dispose();
      renderer.dispose();
    };
  };
}

export interface HoldMoveOptions {
  domElement: HTMLElement;
  onMovePoint: (clientX: number, clientY: number, showPulse: boolean) => void;
  onRightClick?: (clientX: number, clientY: number) => boolean;
  isBlocked?: () => boolean;
  repeatIntervalSec?: number;
  pulseIntervalSec?: number;
}

export interface HoldMoveNavigation {
  readonly active: boolean;
  update(dt: number): void;
  dispose(): void;
}

/**
 * Permite tanto o clique único com o botão direito quanto segurar e arrastar o mouse
 * para o personagem seguir continuamente o cursor pelo mapa.
 */
export function createHoldMoveNavigation(options: HoldMoveOptions): HoldMoveNavigation {
  const {
    domElement,
    onMovePoint,
    onRightClick,
    isBlocked,
    repeatIntervalSec = 0.075,
    pulseIntervalSec = 0.34,
  } = options;

  let holding = false;
  let lastX = 0;
  let lastY = 0;
  let sampleTimer = 0;
  let pulseTimer = 0;

  const stop = () => {
    holding = false;
    sampleTimer = 0;
    pulseTimer = 0;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 2) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!isBlocked?.() && onRightClick?.(e.clientX, e.clientY)) {
      stop();
      return;
    }
    holding = true;
    lastX = e.clientX;
    lastY = e.clientY;
    sampleTimer = 0;
    pulseTimer = 0;
    if (!isBlocked?.()) {
      onMovePoint(lastX, lastY, true);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!holding) return;
    if ((e.buttons & 2) === 0) {
      stop();
      return;
    }
    lastX = e.clientX;
    lastY = e.clientY;
  };

  const onPointerUp = (e: PointerEvent) => {
    if (e.button === 2) stop();
  };

  const onContextMenu = (e: MouseEvent) => e.preventDefault();

  domElement.addEventListener('pointerdown', onPointerDown, true);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', stop, { passive: true });
  window.addEventListener('blur', stop);
  domElement.addEventListener('contextmenu', onContextMenu);

  return {
    get active() {
      return holding;
    },
    update(dt: number) {
      if (!holding || isBlocked?.()) return;
      const safeDt = Math.min(Math.max(dt, 0), 0.1);
      sampleTimer += safeDt;
      pulseTimer += safeDt;
      if (sampleTimer >= repeatIntervalSec) {
        sampleTimer = 0;
        const showPulse = pulseTimer >= pulseIntervalSec;
        if (showPulse) pulseTimer = 0;
        onMovePoint(lastX, lastY, showPulse);
      }
    },
    dispose() {
      stop();
      domElement.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('blur', stop);
      domElement.removeEventListener('contextmenu', onContextMenu);
    },
  };
}

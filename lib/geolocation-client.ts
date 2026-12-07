export type DevicePosition = {
  latitude: number;
  longitude: number;
  accuracyM: number;
};

function toDevicePosition(pos: GeolocationPosition): DevicePosition {
  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    accuracyM: pos.coords.accuracy,
  };
}

function getCurrentDevicePosition(options: PositionOptions): Promise<DevicePosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(toDevicePosition(pos)),
      reject,
      options
    );
  });
}

/** 수동 조회: GPS가 안정될 때까지 잠시 관측 후 가장 정밀한 좌표 사용 */
function watchRefinedDevicePosition(maxMs: number): Promise<DevicePosition> {
  return new Promise((resolve, reject) => {
    let watchId: number | null = null;
    let best: DevicePosition | null = null;
    let updates = 0;

    const stop = () => {
      if (watchId != null) navigator.geolocation.clearWatch(watchId);
    };

    const timer = window.setTimeout(() => {
      stop();
      if (best) resolve(best);
      else reject(new Error("timeout"));
    }, maxMs);

    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        updates += 1;
        const cur = toDevicePosition(pos);
        if (!best || cur.accuracyM < best.accuracyM) best = cur;
        const accurateEnough = cur.accuracyM <= 80;
        const goodEnoughAfterSamples =
          updates >= 3 && best.accuracyM <= 200;
        if (accurateEnough || goodEnoughAfterSamples) {
          window.clearTimeout(timer);
          stop();
          resolve(best);
        }
      },
      (err) => {
        window.clearTimeout(timer);
        stop();
        if (best) resolve(best);
        else reject(err);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: maxMs,
      }
    );
  });
}

/**
 * 모바일에서 네트워크 위치(저정밀) 대신 GPS 우선.
 * fresh=true(F3): 캐시 없이 고정밀 관측.
 */
export async function acquireDevicePosition(fresh: boolean): Promise<DevicePosition> {
  if (!navigator.geolocation) {
    throw new Error("unsupported");
  }

  if (fresh) {
    try {
      return await watchRefinedDevicePosition(20_000);
    } catch {
      return getCurrentDevicePosition({
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 20_000,
      });
    }
  }

  return getCurrentDevicePosition({
    enableHighAccuracy: true,
    maximumAge: 15_000,
    timeout: 15_000,
  });
}

export function formatLocationAccuracyHint(accuracyM: number): string | null {
  if (!Number.isFinite(accuracyM) || accuracyM <= 400) return null;
  return `위치가 대략적입니다(오차 약 ${Math.round(accuracyM)}m). 실외·창가에서 [내 위치]를 다시 시도해 보세요.`;
}
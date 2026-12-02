import { NextRequest, NextResponse } from "next/server";
import { buildWeatherBundle } from "@/lib/weather-fetch.server";
import {
  resolveCoordsForRegion,
  resolveWeatherPlace,
} from "@/lib/weather-region.server";

export async function GET(request: NextRequest) {
  const regionCode = request.nextUrl.searchParams.get("region_code");
  if (!regionCode) {
    return NextResponse.json(
      { error: "region_code가 필요합니다." },
      { status: 400 }
    );
  }

  const latParam = request.nextUrl.searchParams.get("lat");
  const lngParam = request.nextUrl.searchParams.get("lng");
  let override: { lat: number; lng: number } | null = null;
  if (latParam != null && lngParam != null) {
    const lat = Number(latParam);
    const lng = Number(lngParam);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      override = { lat, lng };
    }
  }

  try {
    const [{ placeLabel, newsQuery }, coords] = await Promise.all([
      resolveWeatherPlace(regionCode),
      resolveCoordsForRegion(regionCode, override),
    ]);
    const bundle = await buildWeatherBundle({
      lat: coords.lat,
      lng: coords.lng,
      placeLabel,
      newsQuery,
    });
    return NextResponse.json(bundle);
  } catch (e) {
    const message = e instanceof Error ? e.message : "날씨 조회 실패";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
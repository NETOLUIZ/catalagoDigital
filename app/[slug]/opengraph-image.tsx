import { ImageResponse } from "next/og";
import { getPublicStore } from "@/lib/api/public";

export const alt = "Catálogo da loja";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getPublicStore(slug);
  const palette = {
    STREET: { bg: "#0b0b0c", fg: "#f5f5f4", accent: "#a3e635" },
    REFINED: { bg: "#f6f1e7", fg: "#2a2117", accent: "#7a5c1a" },
    URBAN: { bg: "#f5f2e8", fg: "#39271e", accent: "#b74428" },
  } as const;
  const { bg, fg, accent } = palette[store?.theme ?? "REFINED"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: bg,
          color: fg,
          padding: 80,
        }}
      >
        <div style={{ width: 72, height: 10, background: accent, marginBottom: 32 }} />
        <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>
          {store?.name ?? "Catálogo Virtual"}
        </div>
        <div style={{ fontSize: 30, marginTop: 24, color: accent }}>
          {store?.tagline ?? ""}
        </div>
      </div>
    ),
    size
  );
}

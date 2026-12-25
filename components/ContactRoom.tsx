"use client";

interface ContactRoomProps {
  onBackToTop: () => void;
  onOpenIndex: () => void;
}

export function ContactRoom({ onBackToTop, onOpenIndex }: ContactRoomProps) {
  return (
    <section
      id="sala-contacto"
      aria-label="Sala de Contacto"
      className="hairline-t relative z-10 bg-[#0E0E0D] px-6 pb-36 pt-24 md:px-12 md:pb-44 md:pt-32"
    >
      <div className="mx-auto max-w-[1440px]">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A96A]">
          — 04 / 04 · SALA DE CONTACTO
        </p>

        <div className="mt-10 grid grid-cols-1 gap-16 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Acquisition & Private Visits */}
          <div className="lg:col-span-7">
            <h2 className="font-serif text-4xl font-normal leading-[1.05] text-[#F4F1EA] sm:text-5xl md:text-6xl">
              Adquisiciones y{" "}
              <span className="italic text-[#C8A96A]">visitas privadas.</span>
            </h2>
            <p className="mt-6 max-w-xl text-sm font-light leading-relaxed text-[#F4F1EA]/70 md:text-base">
              Todas las piezas originales de{" "}
              <span className="text-[#F4F1EA]">Casa del Trazo</span> se entregan
              con certificado de autenticidad firmado por el artista y embalaje
              museográfico para envíos nacionales e internacionales.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <a
                href="mailto:galeria@casadeltrazo.art?subject=Consulta%20privada%20%E2%80%94%20Casa%20del%20Trazo"
                className="inline-flex items-center gap-3 rounded-full bg-[#F4F1EA] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#0E0E0D] transition-colors duration-300 hover:bg-[#C8A96A]"
              >
                <span>Escribir a la galería</span>
                <span aria-hidden="true">↗</span>
              </a>

              <button
                type="button"
                onClick={onOpenIndex}
                className="inline-flex items-center gap-2 rounded-full border border-[#F4F1EA]/25 px-6 py-3.5 text-xs uppercase tracking-[0.18em] text-[#F4F1EA] transition-colors duration-300 hover:border-[#C8A96A] hover:text-[#C8A96A]"
              >
                <span>Ver catálogo completo</span>
              </button>
            </div>
          </div>

          {/* Right Column: Editorial Contact Details */}
          <div className="hairline-t pt-8 lg:col-span-5 lg:border-t-0 lg:border-l lg:border-[#F4F1EA]/14 lg:pl-12 lg:pt-0">
            <dl className="divide-y divide-[#F4F1EA]/14 text-sm">
              <div className="py-5 first:pt-0">
                <dt className="text-[10px] uppercase tracking-[0.22em] text-[#F4F1EA]/50">
                  Atención curatorial
                </dt>
                <dd className="mt-2 font-serif text-2xl text-[#F4F1EA]">
                  <a
                    href="mailto:galeria@casadeltrazo.art"
                    className="transition-colors hover:text-[#C8A96A]"
                  >
                    galeria@casadeltrazo.art
                  </a>
                </dd>
              </div>

              <div className="py-5">
                <dt className="text-[10px] uppercase tracking-[0.22em] text-[#F4F1EA]/50">
                  Visitas al taller
                </dt>
                <dd className="mt-2 font-light text-[#F4F1EA]/80">
                  Con cita previa · Martes a sábado, 11:00 — 19:00 h
                </dd>
              </div>

              <div className="py-5">
                <dt className="text-[10px] uppercase tracking-[0.22em] text-[#F4F1EA]/50">
                  Encargos especiales
                </dt>
                <dd className="mt-2 font-light text-[#F4F1EA]/80">
                  Obra sobre pedido en grafito, carboncillo y acrílico con hoja
                  de oro.
                </dd>
              </div>
            </dl>

            <div className="mt-10 flex items-center justify-between pt-4 text-[10px] uppercase tracking-[0.2em] text-[#F4F1EA]/45">
              <span>© {new Date().getFullYear()} Casa del Trazo</span>
              <button
                type="button"
                onClick={onBackToTop}
                className="text-[#F4F1EA]/70 transition-colors hover:text-[#C8A96A]"
              >
                Volver al patio ↑
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

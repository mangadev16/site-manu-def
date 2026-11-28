import React, { useState } from "react";
import { auth } from "../firebase";
import Header from "./Header";
import { MapPin, Clock, Car, Bus, Phone, ArrowRight, X, Navigation, Building2, CalendarCheck } from "lucide-react";

const Lightbox = ({ foto, onClose }) => (
  <div
    className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    onClick={onClose}
  >
    <button
      className="absolute top-4 right-4 text-white bg-white/10 hover:bg-white/20 rounded-full p-2 transition-all"
      onClick={onClose}
    >
      <X size={20} />
    </button>
    <img
      src={foto.src}
      alt={foto.alt}
      className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl object-contain"
      onClick={e => e.stopPropagation()}
    />
  </div>
);

const Localizacao = () => {
  const [lightboxFoto, setLightboxFoto] = useState(null);

  const nomeCompleto = auth.currentUser?.displayName || "Usuário";
  const nomeUsuario = nomeCompleto.includes("|") ? nomeCompleto.split("|")[0] : nomeCompleto;

  const fotos = [
    { src: "/ipics1.webp", alt: "Consultório IPICS GENOBIE — sala principal", label: "Consultório" },
    { src: "/ipics2.webp", alt: "Sala de atendimento — maca e cadeiras", label: "Atendimento" },
    { src: "/ipics3.png",  alt: "Sala de espera — poltronas e mesa de madeira", label: "Recepção" },
    { src: "/ipics4.png",  alt: "Fachada — IPICS GENOBIE Natal, RN", label: "Fachada" },
    { src: "/ipics5.png",  alt: "Sala de consulta — mesa e cadeira bege", label: "Sala de consulta" },
    { src: "/ipics6.png",  alt: "Ambiente terapêutico — IPICS GENOBIE", label: "Terapia" },
  ];

  const comoChegar = [
    { icon: <Car size={16} />,        titulo: "De carro",     desc: "Estacionamento disponível nas proximidades da clínica." },
    { icon: <Bus size={16} />,        titulo: "De ônibus",    desc: "Linhas com parada próxima ao endereço na zona sul de Natal." },
    { icon: <Navigation size={16} />, titulo: "GPS",          desc: "Busque por \"IPICS GENOBIE\" no Google Maps ou Waze." },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
        .loc-page { font-family: 'DM Sans', sans-serif; }
        .loc-page h1, .loc-page h2 { font-family: 'Playfair Display', serif; }
        .manu-hero-pattern {
          background-image: url('/Vector.png');
          background-repeat: repeat;
          background-size: 1878px 1080px;
        }
        .gallery-item { transition: transform 0.2s, box-shadow 0.2s; }
        .gallery-item:hover { transform: translateY(-3px); box-shadow: 0 12px 30px rgba(5,150,105,0.15); }
        .gallery-img { transition: transform 0.4s; }
        .gallery-item:hover .gallery-img { transform: scale(1.05); }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fu1 { animation: fadeUp 0.6s ease 0.1s both; }
        .fu2 { animation: fadeUp 0.6s ease 0.2s both; }
        .fu3 { animation: fadeUp 0.6s ease 0.3s both; }
      `}</style>

      <div className="loc-page bg-gray-50 min-h-screen">
        <Header nomeUsuario={nomeUsuario} />

        <main>

          {/* ── HERO ── */}
          <section
            className="relative overflow-hidden"
            style={{ background: "linear-gradient(135deg, #3a6448 0%, #508461 50%, #064e3b 100%)" }}
          >
            <div
              className="manu-hero-pattern absolute inset-0 pointer-events-none"
              style={{ opacity: 0.18, zIndex: 0 }}
            />
            <div className="relative z-10 max-w-4xl mx-auto px-6 py-16 lg:py-24 text-center">
              <span className="inline-block bg-[#c8f564]/20 border border-[#c8f564]/40 text-[#c8f564] text-[10px] font-bold uppercase tracking-[0.2em] px-3 py-1.5 rounded-full mb-5 fu1">
                Natal, RN
              </span>
              <h1 className="text-4xl lg:text-5xl font-black text-white leading-tight mb-4 fu2">
                Nossa Localização
              </h1>
              <p className="text-emerald-100/80 text-base max-w-md mx-auto leading-relaxed fu3">
                Atendimento presencial no IPICS GENOBIE, em Natal. Um espaço pensado para o seu conforto e bem-estar.
              </p>
              <div className="mt-8 inline-flex items-center gap-2 bg-white/10 border border-white/20 text-white px-5 py-3 rounded-2xl text-sm font-semibold fu3">
                <MapPin size={16} className="text-[#c8f564]" />
                IPICS GENOBIE — Natal, RN
              </div>
            </div>
          </section>

          {/* ── ENDEREÇO + MAPA ── */}
          <section className="max-w-4xl mx-auto px-6 py-12 lg:py-16">
            <div className="flex flex-col lg:flex-row gap-8 items-start">

              {/* Info endereço */}
              <div className="lg:w-2/5 space-y-5">
                <div>
                  <p className="text-emerald-600 text-[11px] font-semibold uppercase tracking-[0.2em] mb-2">Endereço</p>
                  <h2 className="text-2xl lg:text-3xl font-black text-[#064e3b] mb-3">Como nos encontrar</h2>
                  <p className="text-gray-500 text-sm leading-relaxed">
                    A clínica está localizada no IPICS GENOBIE, referência em saúde integrativa em Natal, Rio Grande do Norte.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 px-4 py-4 rounded-2xl">
                    <div className="w-9 h-9 bg-emerald-600 text-white rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                      <Building2 size={16} />
                    </div>
                    <div>
                      <p className="font-bold text-gray-800 text-sm">IPICS GENOBIE</p>
                      <p className="text-gray-500 text-xs mt-0.5">Natal, Rio Grande do Norte</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 px-4 py-4 rounded-2xl">
                    <div className="w-9 h-9 bg-emerald-600 text-white rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                      <Phone size={16} />
                    </div>
                    <div>
                      <p className="font-bold text-gray-800 text-sm">Fale conosco</p>
                      <p className="text-gray-500 text-xs mt-0.5">Agende pelo site ou WhatsApp</p>
                    </div>
                  </div>
                </div>

                <a
                  href="https://maps.google.com/?q=IPICS+GENOBIE+Natal+RN"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#059669] text-white font-bold px-6 py-3 rounded-xl shadow-md hover:bg-emerald-700 transition-all active:scale-95 text-sm"
                >
                  <Navigation size={15} /> Abrir no Google Maps
                </a>
              </div>

              {/* Foto do local no lugar do mapa */}
              <div className="lg:w-3/5 w-full">
                <div className="rounded-3xl overflow-hidden shadow-xl border border-emerald-100" style={{ height: "360px" }}>
                  <img
                    src="/ipics4.png"
                    alt="Fachada IPICS GENOBIE — Natal, RN"
                    className="w-full h-full object-cover"
                  />
                </div>
                
              </div>
            </div>
          </section>

          {/* ── HORÁRIOS DE ATENDIMENTO ── */}
          <section className="bg-white border-y border-gray-100 py-12 lg:py-14">
            <div className="max-w-4xl mx-auto px-6">
              <p className="text-emerald-600 text-[11px] font-semibold uppercase tracking-[0.2em] mb-2">Funcionamento</p>
              <h2 className="text-2xl lg:text-3xl font-black text-[#064e3b] mb-8">Horários de atendimento</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
                {[
                  { dia: "Segunda-feira", tipo: "Manhã", hora: "08:00 – 12:00",                          manha: true,  tarde: false },
                  { dia: "Terça-feira",   tipo: "Manhã e Tarde", hora: "08:00 – 12:00 / 14:00 – 18:00", manha: true,  tarde: true  },
                  { dia: "Quarta-feira",  tipo: "Manhã e Tarde", hora: "08:00 – 12:00 / 14:00 – 18:00", manha: true,  tarde: true  },
                  { dia: "Quinta-feira",  tipo: "Manhã", hora: "08:00 – 12:00",                          manha: true,  tarde: false },
                  { dia: "Sexta-feira",   tipo: "Manhã e Tarde", hora: "08:00 – 12:00 / 14:00 – 18:00", manha: true,  tarde: true  },
                ].map((h, i) => (
                  <div
                    key={i}
                    className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 shadow-sm hover:shadow-md transition-all"
                  >
                    {/* Faixa lateral verde */}
                    <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl bg-gradient-to-b from-emerald-400 to-teal-500" />
                    <div className="pl-3">
                      <div className="flex items-center justify-between mb-3">
                        <p className="font-black text-gray-800 text-sm">{h.dia}</p>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                          {h.tipo}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-emerald-600 shrink-0" />
                        <p className="text-emerald-800 font-semibold text-sm">{h.hora}</p>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-800">Manhã</span>
                        {h.tarde && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-200 text-teal-800">Tarde</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── COMO CHEGAR ── */}
          <section className="max-w-4xl mx-auto px-6 py-12 lg:py-14">
            <p className="text-emerald-600 text-[11px] font-semibold uppercase tracking-[0.2em] mb-2">Acesso</p>
            <h2 className="text-2xl lg:text-3xl font-black text-[#064e3b] mb-8">Como chegar</h2>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {comoChegar.map((c, i) => (
                <div key={i} className="bg-white border border-emerald-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all">
                  <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 text-white rounded-xl flex items-center justify-center mb-4 shadow-sm">
                    {c.icon}
                  </div>
                  <h3 className="font-bold text-gray-800 text-base mb-1.5">{c.titulo}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{c.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── GALERIA DO ESPAÇO ── */}
          <section className="bg-white border-t border-gray-100 py-12 lg:py-14">
            <div className="max-w-4xl mx-auto px-6">
              <p className="text-emerald-600 text-[11px] font-semibold uppercase tracking-[0.2em] mb-2">Galeria</p>
              <h2 className="text-2xl lg:text-3xl font-black text-[#064e3b] mb-2">Nosso espaço</h2>
              <p className="text-gray-400 text-xs mb-6 font-medium">Conheça o ambiente antes da sua consulta</p>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 lg:gap-3">
                {fotos.map((foto, i) => (
                  <div
                    key={i}
                    className={`gallery-item overflow-hidden rounded-xl lg:rounded-2xl shadow-sm cursor-pointer relative ${i === 0 ? "col-span-2 lg:col-span-1 lg:row-span-2" : ""}`}
                    onClick={() => setLightboxFoto(foto)}
                  >
                    <img
                      src={foto.src}
                      alt={foto.alt}
                      className="gallery-img w-full h-full object-cover"
                      style={{ minHeight: i === 0 ? "220px" : "150px" }}
                    />
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-3 opacity-0 hover:opacity-100 transition-all">
                      <span className="text-white text-xs font-semibold">{foto.label}</span>
                      <p className="text-white/70 text-[10px]">{foto.alt}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── CTA ── */}
          <section
            className="relative overflow-hidden py-14 px-6"
            style={{ background: "linear-gradient(135deg, #3a6448 0%, #508461 100%)" }}
          >
            <div
              className="manu-hero-pattern absolute inset-0 pointer-events-none"
              style={{ opacity: 0.15, zIndex: 0 }}
            />
            <div className="relative z-10 max-w-lg mx-auto text-center">
              <p className="text-[#c8f564] text-[11px] font-semibold uppercase tracking-[0.2em] mb-2">Próximo passo</p>
              <h2 className="text-2xl lg:text-3xl font-black text-white mb-3">Pronta para te receber</h2>
              <p className="text-emerald-100/80 text-sm mb-7 leading-relaxed">
                Agende sua consulta presencial e venha conhecer nosso espaço em Natal, RN.
              </p>
              <a
                href="/agendamento"
                className="inline-flex items-center gap-2 bg-[#c8f564] text-[#064e3b] font-bold px-9 py-3.5 rounded-xl shadow-lg hover:bg-lime-300 transition-all active:scale-95"
              >
                <CalendarCheck size={16} /> Agendar consulta
              </a>
            </div>
          </section>

        </main>
      </div>

      {lightboxFoto && (
        <Lightbox foto={lightboxFoto} onClose={() => setLightboxFoto(null)} />
      )}
    </>
  );
};

export default Localizacao;
import React, { useEffect } from "react";
import { auth } from "../firebase";
import { useNavigate } from "react-router-dom";
import { Apple, Thermometer, Pill } from "lucide-react";
import Header from "./Header";
import { useProtectedAction } from "../hooks/useProtectedAction";
import ModalLoginPrompt from "../components/ModalLoginPrompt";

const IconeAcupuntura = ({ size = 24, className = "" }) => (
  <span
    className={className}
    style={{
      display: "inline-block",
      width: size,
      height: size,
      backgroundColor: "currentColor",
      WebkitMaskImage: "url(/orelha.png)",
      maskImage: "url(/orelha.png)",
      WebkitMaskSize: "contain",
      maskSize: "contain",
      WebkitMaskRepeat: "no-repeat",
      maskRepeat: "no-repeat",
      WebkitMaskPosition: "center",
      maskPosition: "center",
    }}
  />
);

const Dashboard = () => {
  const navigate = useNavigate();
  const nomeCompleto = auth.currentUser?.displayName || "Visitante";
  const nomeUsuario = nomeCompleto.includes("|") ? nomeCompleto.split("|")[0] : nomeCompleto;

  const { showModal, setShowModal, modalConfig, executeProtectedAction, confirmLogin } = useProtectedAction();

  const MSG_LOGIN = {
    title: "Login necessário",
    message: "Para agendar uma consulta você precisa estar logado. Leva menos de 1 minuto!",
  };

  useEffect(() => {
    const isMobile = window.innerWidth < 1024;
    if (isMobile) {
      document.body.style.overflow = "hidden";
      document.body.style.position = "fixed";
      document.body.style.width = "100%";
    }
    return () => {
      document.body.style.overflow = "auto";
      document.body.style.position = "static";
    };
  }, []);

  const servicos = [
    { id: 1, nome: "Nutrição",   desc: "Planos alimentares personalizados.", icon: <Apple className="text-emerald-600" size={24} />,        path: "/nutricao" },
    { id: 3, nome: "Farmácia",   desc: "Orientação farmacêutica e fórmulas.", icon: <Pill className="text-emerald-600" size={24} />,  path: "/farmacia" },
    { id: 2, nome: "Acupuntura", desc: "Equilíbrio e alívio de dores.",       icon: <IconeAcupuntura className="text-emerald-600" size={28} />,      path: "/acupuntura" }
    
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
        .dashboard-root { font-family: 'DM Sans', sans-serif; }
        .manu-hero-pattern {
          background-image: url('/Vector.png');
          background-repeat: repeat;
          background-size: 1878px 1080px;
        }
        .card-servico { transition: transform 0.2s, box-shadow 0.2s; }
        .card-servico:hover { transform: translateY(-5px); box-shadow: 0 20px 40px rgba(5,150,105,0.15); }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fade-up   { animation: fadeUp 0.5s ease forwards; }
        .fade-up-2 { animation: fadeUp 0.5s 0.1s ease forwards; opacity: 0; }
        .fade-up-3 { animation: fadeUp 0.5s 0.2s ease forwards; opacity: 0; }
        .fade-up-4 { animation: fadeUp 0.5s 0.3s ease forwards; opacity: 0; }
      `}</style>

      <div className="dashboard-root fixed inset-0 h-screen w-full font-sans flex flex-col overflow-hidden"
        style={{ background: "linear-gradient(160deg, #f0fdf4 0%, #f8fafc 60%, #ecfdf5 100%)" }}>

        <Header nomeUsuario={nomeUsuario} />

        <main className="flex-1 overflow-y-auto flex flex-col items-center px-4 py-8 lg:py-14">

          {/* Saudação */}
          <div className="w-full max-w-4xl mb-8 lg:mb-12 fade-up">
            <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[11px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-3">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              Agendamentos abertos
            </div>
            <h1 className="text-2xl lg:text-4xl font-black text-[#064e3b] leading-tight">
              Olá, {nomeUsuario.split(" ")[0]}! 
            </h1>
            <p className="text-gray-500 text-sm lg:text-base mt-1">
              Escolha um serviço e cuide da sua saúde hoje.
            </p>
          </div>

          {/* Cards de serviço */}
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 mb-8">
            {servicos.map((s, i) => (
              <div
                key={s.id}
                onClick={() => navigate(s.path)}
                className={`card-servico bg-white rounded-3xl border border-emerald-100 shadow-sm cursor-pointer flex lg:flex-col items-center gap-5 px-5 py-5 lg:p-8 lg:text-center fade-up-${i + 2}`}
              >
                <div className="shrink-0 w-14 h-14 lg:w-20 lg:h-20 rounded-2xl lg:rounded-[25px] flex items-center justify-center lg:mx-auto"
                  style={{ background: "linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)" }}>
                  <span className="scale-110">{s.icon}</span>
                </div>
                <div className="flex flex-col lg:items-center min-w-0">
                  <h3 className="font-black text-base lg:text-xl text-[#064e3b]">{s.nome}</h3>
                  <p className="text-gray-400 text-xs lg:text-sm mt-0.5 leading-relaxed">{s.desc}</p>
                </div>
                <div className="ml-auto lg:hidden shrink-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Botão Agendar */}
          <div className="w-full max-w-4xl fade-up-4">
            <button
              onClick={() => executeProtectedAction(() => navigate("/agendamento"), MSG_LOGIN)}
              className="w-full lg:max-w-xs py-4 lg:py-5 font-black text-base lg:text-lg text-[#064e3b] rounded-2xl shadow-lg active:scale-95 transition-all lg:mx-auto flex items-center justify-center gap-2"
              style={{ background: "linear-gradient(135deg, #c8f564 0%, #a3e635 100%)" }}
            >
              Agendar consulta
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#064e3b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
          </div>

        </main>
      </div>

      <ModalLoginPrompt
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onConfirm={confirmLogin}
        title={modalConfig.title}
        message={modalConfig.message}
      />
    </>
  );
};

export default Dashboard;
import React from "react";
import { useNavigate } from "react-router-dom";
import { X, CheckCircle2, Clock, RotateCcw, Gift, AlertCircle, DollarSign, MessageCircle, ArrowRight } from "lucide-react";

const SECOES = [
  {
    icon: <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />,
    titulo: "Serviços incluídos",
    itens: [
      "Primeira consulta: até 1h30, com avaliação clínica e nutricional e elaboração de plano alimentar.",
      "Retorno: até 30 minutos, dentro de 30 dias, para ajustes e acompanhamento.",
      "Suporte para dúvidas via WhatsApp em horário comercial (resposta em até 24h úteis).",
    ],
  },
  {
    icon: <Gift size={16} className="text-purple-500 shrink-0 mt-0.5" />,
    titulo: "Bônus",
    itens: [
      "Plano alimentar individualizado via plataforma WebDiet.",
      "Acompanhamento remoto pelo aplicativo WebDiet.",
    ],
  },
  {
    icon: <AlertCircle size={16} className="text-slate-500 shrink-0 mt-0.5" />,
    titulo: "Cancelamentos e Remarcações",
    itens: [
      "Cancelamentos devem ser informados com 24h de antecedência.",
      "Ausência sem aviso prévio será considerada consulta realizada, sem reembolso.",
      "A nutricionista poderá remarcar em casos de força maior.",
    ],
  },
  {
    icon: <DollarSign size={16} className="text-emerald-600 shrink-0 mt-0.5" />,
    titulo: "Valor da consulta",
    itens: [
      "R$200,00, com forma de pagamento acordado entre as partes.",
    ],
  },
];

const ModalTermosConsulta = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <>
      <style>{`
        @keyframes tcFadeIn  { from { opacity: 0 } to { opacity: 1 } }
        @keyframes tcSlideUp { from { opacity: 0; transform: translateY(20px) scale(.97) } to { opacity: 1; transform: translateY(0) scale(1) } }
        .tc-backdrop { animation: tcFadeIn  .2s ease forwards }
        .tc-card     { animation: tcSlideUp .25s ease forwards }
      `}</style>

      <div
        className="tc-backdrop fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:px-4"
        style={{ background: "rgba(4,24,16,.55)", backdropFilter: "blur(8px)" }}
        onClick={onClose}
      >
        <div
          className="tc-card w-full sm:max-w-md bg-white sm:rounded-3xl rounded-t-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="shrink-0 flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
            <div>
              <h2 className="text-[17px] font-black text-gray-900">Antes de agendar</h2>
              <p className="text-[12px] text-gray-400 mt-0.5">Confira as informações da consulta</p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              <X size={15} className="text-gray-500" />
            </button>
          </div>

          {/* Conteúdo com scroll */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {SECOES.map((s, i) => (
              <div key={i} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  {s.icon}
                  <p className="text-[12px] font-black uppercase tracking-wider text-gray-700">{s.titulo}</p>
                </div>
                <ul className="space-y-1.5 pl-1">
                  {s.itens.map((item, j) => (
                    <li key={j} className="flex items-start gap-2 text-[13px] text-gray-600 leading-snug">
                      <span className="mt-1.5 w-1 h-1 rounded-full bg-gray-300 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                {i < SECOES.length - 1 && <div className="h-px bg-gray-100 mt-1" />}
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="shrink-0 px-6 py-5 border-t border-gray-100 space-y-2">
            <button
              onClick={onConfirm}
              className="w-full flex items-center justify-between bg-[#059669] hover:bg-emerald-700 text-white font-bold px-5 py-3.5 rounded-2xl text-[13px] transition-all active:scale-95 shadow-md shadow-emerald-200"
            >
              <span>Entendido, continuar</span>
              <ArrowRight size={16} />
            </button>
            <button
              onClick={onClose}
              className="w-full text-gray-400 hover:text-gray-600 font-semibold py-2 text-[13px] transition-colors"
            >
              Voltar
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default ModalTermosConsulta;
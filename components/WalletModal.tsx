
import React, { useState } from 'react';
import { UserProfile } from '../types';

interface WalletModalProps {
  onClose: () => void;
  onDepositConfirm: (amount: number) => void;
  onWithdrawConfirm: (amount: number, pixKey: string) => void;
  balance: number;
  userProfile: UserProfile; // Novo
}

const PIX_KEY = "00020126580014br.gov.bcb.pix013625503d0e-c00c-4f88-8ce7-f8d0653545d852040000530398654040.015802BR5922Dorvalina F D S Borges6011Sao Goncalo62290525WPY2d48fb50102140d493d86c63049F86";
const DEPOSIT_AMOUNTS = [10, 20, 30, 50, 100, 200, 500];
const BANKS = ["Nubank", "Inter", "Itaú", "Bradesco", "Banco do Brasil", "Caixa", "Santander", "C6 Bank", "Original", "Neon"];

const WalletModal: React.FC<WalletModalProps> = ({ onClose, onDepositConfirm, onWithdrawConfirm, balance, userProfile }) => {
  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw'>('deposit');
  
  // Deposit State
  const [selectedDepositAmount, setSelectedDepositAmount] = useState<number | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isProcessingDeposit, setIsProcessingDeposit] = useState(false);

  // Withdraw State
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [pixKeyType, setPixKeyType] = useState('cpf');
  const [pixKey, setPixKey] = useState(userProfile.cpf || ''); // Auto-fill if available
  const [bank, setBank] = useState(userProfile.bankName || '');
  const [withdrawalPin, setWithdrawalPin] = useState('');
  
  const [isProcessingWithdraw, setIsProcessingWithdraw] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  // Deposit Logic
  const handleCopy = () => {
    navigator.clipboard.writeText(PIX_KEY);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleConfirmDeposit = () => {
      if (!selectedDepositAmount) return;
      setIsProcessingDeposit(true);
      setTimeout(() => {
          onDepositConfirm(selectedDepositAmount);
          onClose();
      }, 2500);
  };

  // Withdraw Logic
  const handleConfirmWithdraw = () => {
    if (!userProfile.withdrawalPin) {
        setWithdrawError("Você precisa definir uma senha de saque no seu perfil primeiro.");
        return;
    }

    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
        setWithdrawError("Digite um valor válido.");
        return;
    }
    if (amount > balance) {
        setWithdrawError("Saldo insuficiente.");
        return;
    }
    if (amount < 20) {
        setWithdrawError("O valor mínimo para saque é R$ 20,00.");
        return;
    }
    if (!pixKey || pixKey.length < 5) {
        setWithdrawError("Chave PIX inválida.");
        return;
    }
    if (!bank) {
        setWithdrawError("Selecione ou digite o nome do banco.");
        return;
    }
    if (withdrawalPin !== userProfile.withdrawalPin) {
        setWithdrawError("Senha de saque incorreta.");
        return;
    }

    // Regra de Titularidade (Simulada)
    if (!userProfile.cpf) {
        setWithdrawError("Complete seu cadastro (CPF) antes de sacar.");
        return;
    }

    setWithdrawError(null);
    setIsProcessingWithdraw(true);
    
    setTimeout(() => {
        onWithdrawConfirm(amount, pixKey);
        onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-[#1b1c1d] w-full max-w-md rounded-3xl border border-white/10 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header with Balance */}
        <div className="bg-[#141516] p-6 pb-0">
           <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-black text-white italic uppercase tracking-tighter">Minha Carteira</h2>
                <button onClick={onClose} className="bg-white/5 hover:bg-white/10 p-2 rounded-full text-white transition-colors">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
           </div>
           
           <div className="bg-black/30 p-4 rounded-2xl border border-white/5 flex flex-col items-center">
                <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Saldo Disponível</span>
                <span className="text-3xl font-black text-white italic tracking-tight">R$ {balance.toFixed(2)}</span>
           </div>

           <div className="flex mt-6 border-b border-white/5">
                <button 
                    onClick={() => setActiveTab('deposit')}
                    className={`flex-1 pb-4 text-xs font-black uppercase tracking-widest relative transition-colors ${activeTab === 'deposit' ? 'text-[#28a745]' : 'text-white/30 hover:text-white/60'}`}
                >
                    Depositar
                    {activeTab === 'deposit' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-[#28a745]" />}
                </button>
                <button 
                    onClick={() => setActiveTab('withdraw')}
                    className={`flex-1 pb-4 text-xs font-black uppercase tracking-widest relative transition-colors ${activeTab === 'withdraw' ? 'text-[#d97d1b]' : 'text-white/30 hover:text-white/60'}`}
                >
                    Sacar
                    {activeTab === 'withdraw' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-[#d97d1b]" />}
                </button>
           </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto no-scrollbar flex-1 bg-[#050505]">
           
           {/* --- DEPOSIT TAB --- */}
           {activeTab === 'deposit' && (
              <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                {selectedDepositAmount === null ? (
                    <div>
                        <span className="text-xs font-bold text-white/50 block mb-4">Selecione o valor do aporte:</span>
                        <div className="grid grid-cols-3 gap-3">
                            {DEPOSIT_AMOUNTS.map(amount => (
                                <button 
                                    key={amount}
                                    onClick={() => setSelectedDepositAmount(amount)}
                                    className="bg-[#1b1c1d] hover:bg-[#2c2d30] border border-white/10 text-white py-3 rounded-xl font-black text-sm transition-all active:scale-95 shadow-lg group relative overflow-hidden"
                                >
                                    R$ {amount}
                                    <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </button>
                            ))}
                        </div>
                        <div className="mt-4 p-3 bg-white/5 rounded-xl border border-white/5 text-[10px] text-white/50 text-center">
                            ⚠️ Depósitos apenas de contas com a mesma titularidade (CPF) cadastrada.
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-4 text-center">
                        <div className="flex items-center gap-2 text-sm font-bold text-white/60">
                             <span>Valor selecionado:</span>
                             <span className="text-[#28a745] font-black text-lg">R$ {selectedDepositAmount.toFixed(2)}</span>
                        </div>
                        
                        <img 
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(PIX_KEY)}`}
                            alt="QR Code PIX"
                            className="bg-white p-2 rounded-xl shadow-inner w-40 h-40"
                        />

                        <div className="w-full">
                            <span className="text-[9px] font-bold text-white/30 uppercase tracking-widest block mb-2">PIX Copia e Cola</span>
                            <div className="w-full bg-[#1b1c1d] p-3 rounded-xl border border-white/10 flex items-center gap-2">
                                <p className="text-[10px] font-mono text-white/40 overflow-hidden text-ellipsis whitespace-nowrap flex-1 text-left">
                                    {PIX_KEY}
                                </p>
                                <button 
                                    onClick={handleCopy}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-colors shrink-0 ${isCopied ? 'bg-[#28a745] text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
                                >
                                    {isCopied ? 'Copiado!' : 'Copiar'}
                                </button>
                            </div>
                        </div>

                        <div className="w-full mt-2 space-y-3">
                            <button 
                                onClick={handleConfirmDeposit}
                                disabled={isProcessingDeposit}
                                className="w-full bg-[#28a745] hover:bg-[#218838] disabled:bg-gray-700 disabled:cursor-wait text-white font-black py-4 rounded-xl transition-all text-xs uppercase tracking-widest shadow-[0_4px_15px_rgba(40,167,69,0.3)] flex items-center justify-center gap-2"
                            >
                                {isProcessingDeposit && <div className="w-3 h-3 border-2 border-white/50 border-t-white rounded-full animate-spin" />}
                                {isProcessingDeposit ? 'Verificando...' : 'Confirmar Pagamento'}
                            </button>
                            <button 
                                onClick={() => setSelectedDepositAmount(null)}
                                disabled={isProcessingDeposit}
                                className="text-xs font-bold text-white/40 hover:text-white transition-colors"
                            >
                                Voltar e selecionar outro valor
                            </button>
                        </div>
                    </div>
                )}
              </div>
           )}

           {/* --- WITHDRAW TAB --- */}
           {activeTab === 'withdraw' && (
               <div className="animate-in fade-in slide-in-from-left-4 duration-300 space-y-4">
                   
                   <div className="bg-[#e51a31]/10 border border-[#e51a31]/30 p-3 rounded-xl flex gap-3 items-start">
                        <svg className="text-[#e51a31] shrink-0 mt-0.5" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                        <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-[#e51a31] uppercase">Regra de Ouro</span>
                            <p className="text-[10px] text-white/60 leading-relaxed">
                                Saques permitidos APENAS para contas de mesma titularidade.
                                <br/>CPF: <strong className="text-white">{userProfile.cpf || "Não cadastrado"}</strong>
                            </p>
                        </div>
                    </div>

                   <div className="space-y-1">
                        <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest pl-1">Valor do Saque (R$)</label>
                        <div className="relative">
                            <input 
                                type="number" 
                                placeholder="0.00"
                                value={withdrawAmount}
                                onChange={(e) => setWithdrawAmount(e.target.value)}
                                className="w-full bg-[#1b1c1d] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-[#d97d1b] focus:outline-none transition-colors placeholder:text-white/20 font-bold"
                            />
                            <button 
                                onClick={() => setWithdrawAmount(balance.toFixed(2))}
                                className="absolute right-3 top-2.5 text-[9px] font-black bg-white/10 hover:bg-white/20 text-white/60 hover:text-white px-2 py-1 rounded-md transition-colors uppercase"
                            >
                                Máx
                            </button>
                        </div>
                   </div>

                   <div className="space-y-1">
                        <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest pl-1">Instituição Bancária</label>
                        <select 
                            value={bank} 
                            onChange={(e) => setBank(e.target.value)}
                            className="w-full bg-[#1b1c1d] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-[#d97d1b] outline-none appearance-none"
                        >
                            <option value="">Selecione o banco</option>
                            {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
                            <option value="other">Outro (Digitar na chave)</option>
                        </select>
                   </div>

                   <div className="space-y-1">
                        <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest pl-1">Chave PIX</label>
                        <div className="flex gap-2 mb-2">
                             {['cpf', 'email', 'phone', 'random'].map(type => (
                                 <button
                                    key={type}
                                    onClick={() => setPixKeyType(type)}
                                    className={`flex-1 py-1.5 rounded-lg text-[8px] font-black uppercase border transition-all ${
                                        pixKeyType === type 
                                        ? 'bg-[#d97d1b] border-[#d97d1b] text-white shadow-lg' 
                                        : 'bg-[#1b1c1d] border-white/10 text-white/30 hover:bg-white/5'
                                    }`}
                                 >
                                     {type === 'cpf' ? 'CPF' : type === 'email' ? 'E-mail' : type === 'phone' ? 'Cel' : 'Aleat.'}
                                 </button>
                             ))}
                        </div>
                        <input 
                            type="text" 
                            placeholder={pixKeyType === 'cpf' ? '000.000.000-00' : 'Sua chave aqui'}
                            value={pixKey}
                            onChange={(e) => setPixKey(e.target.value)}
                            className="w-full bg-[#1b1c1d] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-[#d97d1b] focus:outline-none transition-colors placeholder:text-white/20"
                        />
                   </div>

                   <div className="space-y-1">
                        <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest pl-1">Senha de Saque (6 Dígitos)</label>
                        <input 
                            type="password" 
                            maxLength={6}
                            placeholder="******"
                            value={withdrawalPin}
                            onChange={(e) => setWithdrawalPin(e.target.value.replace(/\D/g,''))}
                            className="w-full bg-[#1b1c1d] border border-white/10 rounded-xl px-4 py-3 text-sm text-white text-center tracking-[0.5em] focus:border-[#d97d1b] focus:outline-none transition-colors placeholder:text-white/20 font-bold"
                        />
                   </div>

                   {withdrawError && (
                       <div className="text-[10px] font-bold text-[#e51a31] bg-[#e51a31]/10 p-2 rounded-lg text-center animate-in fade-in border border-[#e51a31]/20">
                           {withdrawError}
                       </div>
                   )}

                   <button 
                        onClick={handleConfirmWithdraw}
                        disabled={isProcessingWithdraw}
                        className="w-full mt-2 bg-[#d97d1b] hover:bg-[#b66614] disabled:bg-gray-700 disabled:cursor-wait text-white font-black py-4 rounded-xl transition-all text-xs uppercase tracking-widest shadow-[0_4px_15px_rgba(217,125,27,0.3)] flex items-center justify-center gap-2"
                    >
                        {isProcessingWithdraw && <div className="w-3 h-3 border-2 border-white/50 border-t-white rounded-full animate-spin" />}
                        {isProcessingWithdraw ? 'Processando Saque...' : 'Solicitar Saque'}
                    </button>

               </div>
           )}

        </div>
      </div>
    </div>
  );
};

export default WalletModal;

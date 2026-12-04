import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './meusAgendamentosClientes.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3333';
const labels = { agendado: 'Agendado', confirmado: 'Confirmado', concluido: 'Concluído', cancelado: 'Cancelado', nao_compareceu: 'Não compareceu', aguardando_pagamento: 'Aguardando pagamento' };
const local = d => { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };

async function api(path, options = {}) {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Sessão expirada. Entre novamente.');
    const r = await fetch(`${API}${path}`, { ...options, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    const j = await r.json(); if (!r.ok || j.sucesso === false) throw new Error(j.mensagem || j.message || 'Não foi possível realizar a operação.'); return j.dados;
}
export default function MeusAgendamentosCliente() {
    const navigate = useNavigate();
    const [items, setItems] = useState([]), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [erro, setErro] = useState(''), [msg, setMsg] = useState(''), [edit, setEdit] = useState(null), [inicio, setInicio] = useState('');
    const carregar = useCallback(async () => { setLoading(true); try { setItems(await api('/agendamentos') || []); } catch (e) { setErro(e.message); } finally { setLoading(false); } }, []);

    useEffect(() => { carregar(); }, [carregar]);
    const ativo = a => ['agendado', 'confirmado'].includes(a.agendamento_status) && new Date(a.agendamento_dt_hr_inicio) > new Date();
    async function salvar(e) {
        e.preventDefault(); setBusy(true); setErro(''); setMsg(''); try {
            const d = new Date(inicio); const dur = String(edit.servico_duracao); const parts = dur.split(':').map(Number); const minutos = parts.length > 1 ? parts[0] * 60 + parts[1] + (parts[2] || 0) / 60 : Number(dur);
            if (!Number.isFinite(minutos) || minutos <= 0 || !Number.isFinite(d.getTime())) throw new Error('Data ou duração inválida.');
            await api(`/agendamentos/${edit.agendamento_id}`, { method: 'PUT', body: JSON.stringify({ agendamento_dt_hr_inicio: local(d), agendamento_dt_hr_fim: local(new Date(d.getTime() + minutos * 60000)) }) }); setEdit(null); setMsg('Agendamento atualizado com sucesso!'); await carregar();
        } catch (e) { setErro(e.message); } finally { setBusy(false); }
    }
    async function cancelar(a) { if (!window.confirm('Deseja cancelar este agendamento?')) return; setBusy(true); setErro(''); setMsg(''); try { await api(`/agendamentos/${a.agendamento_id}`, { method: 'DELETE' }); setMsg('Agendamento cancelado.'); await carregar(); } catch (e) { setErro(e.message); } finally { setBusy(false); } }
    return <main className="mac-page"><div className="mac-wrap"><button className="mac-secondary" onClick={() => navigate('/dashboardCliente')}>← Voltar à dashboard</button><header><div><small>BARBEARIA HOPE</small><h1>Meus agendamentos</h1><p>Consulte e gerencie suas reservas.</p></div><button onClick={() => navigate('/agendamento')}>+ Agendar horário</button></header>{erro && <p role="alert" className="mac-error">{erro}</p>}{msg && <p role="status" className="mac-success">{msg}</p>}{loading ? <p>Carregando...</p> : !items.length ? <p>Nenhum agendamento encontrado.</p> : <div className="mac-list">{items.map(a => <article key={a.agendamento_id}><div><small>#{a.agendamento_id}</small><h2>{a.servico_nome}</h2><p>{new Date(a.agendamento_dt_hr_inicio).toLocaleString('pt-BR')} · {a.barbeiro_nome}</p><strong>{Number(a.valor_original ?? a.servico_preco).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong></div><div className="mac-actions"><span className="mac-status">{labels[a.agendamento_status] || a.agendamento_status}</span>{ativo(a) && <><button disabled={busy} onClick={() => { setErro(''); setEdit(a); setInicio(local(new Date(a.agendamento_dt_hr_inicio)).slice(0, 16)); }}>Editar horário</button>{!a.checkout_estado || a.checkout_estado === 'presencial' ? <button className="mac-danger" disabled={busy} onClick={() => cancelar(a)}>Cancelar</button> : <small>Para cancelar pagamento online, contate a administração.</small>}</>}</div></article>)}</div>}{edit && <form className="mac-edit" onSubmit={salvar}><h2>Reagendar {edit.servico_nome}</h2><p>O serviço e o barbeiro permanecem os mesmos. A API verifica a disponibilidade ao salvar.</p><label>Novo dia e horário<input required type="datetime-local" min={local(new Date()).slice(0, 16)} value={inicio} onChange={e => setInicio(e.target.value)} /></label><button disabled={busy} type="submit">Salvar alteração</button> <button disabled={busy} type="button" className="mac-secondary" onClick={() => setEdit(null)}>Voltar</button></form>}</div></main>;
}

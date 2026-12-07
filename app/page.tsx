"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

const areas = ["Saúde","Estética e beleza","Consultoria","Mentoria e desenvolvimento humano","Finanças","Contabilidade","Marketing e comunicação","Vendas","Tecnologia","Jurídico","Educação","Mercado imobiliário","Comércio","Outros"];

type P = {
  nome: string; empresa: string | null; instagram: string; segmento: string;
  especialidade: string; descricao: string | null; cidade: string | null; aceita_propostas: boolean;
};
type Tab = "directory" | "register" | "privacy";

const norm = (s: unknown) =>
  String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Home() {
  const [tab, setTab] = useState<Tab>("directory");
  const [people, setPeople] = useState<P[]>([]);
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");
  const [special, setSpecial] = useState("");
  const [only, setOnly] = useState(false);
  const [sending, setSending] = useState(false);

  async function load() {
    const { data, error } = await supabase
      .from("profissionais")
      .select("nome,empresa,instagram,segmento,especialidade,descricao,cidade,aceita_propostas")
      .order("created_at", { ascending: false });
    if (error) setMsg(error.message);
    else setPeople((data ?? []) as P[]);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  const go = (t: Tab) => { setTab(t); setMsg(""); };

  const visible = people.filter(p =>
    (!filter || p.segmento === filter) &&
    norm(p.especialidade).includes(norm(special)) &&
    norm([p.nome, p.empresa, p.instagram, p.especialidade, p.descricao, p.cidade, p.segmento].join(" ")).includes(norm(q)) &&
    (!only || p.aceita_propostas)
  );

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const token = crypto.randomUUID().slice(0, 8);
    setSending(true);
    const { error } = await supabase.from("profissionais").insert({
      nome: f.get("name"),
      email: String(f.get("email")).trim().toLowerCase(),
      empresa: f.get("brand"),
      instagram: String(f.get("ig")).trim().replace(/^@/, "").toLowerCase(),
      segmento: f.get("area"),
      especialidade: f.get("niche"),
      descricao: f.get("desc"),
      cidade: f.get("city"),
      aceita_propostas: !!f.get("offers"),
      codigo_remocao: token,
    });
    setSending(false);
    if (error) return setMsg(error.code === "23505" ? "Instagram já cadastrado." : error.message);
    form.reset();
    setTab("directory");
    load();
    setMsg("Cadastro publicado. Guarde seu código privado de remoção: " + token);
  }

  async function remove(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const { data, error } = await supabase.rpc("remover_cadastro", {
      p_instagram: String(f.get("ig")).trim().replace(/^@/, "").toLowerCase(),
      p_codigo: String(f.get("token")).trim(),
    });
    if (error) return setMsg(error.message);
    if (!data) return setMsg("Código inválido.");
    form.reset();
    setTab("directory");
    load();
    setMsg("Cadastro removido.");
  }

  async function copyList() {
    try {
      await navigator.clipboard.writeText(visible.filter(p => p.aceita_propostas).map(p => "@" + p.instagram).join("\n"));
      setMsg("Lista autorizada copiada.");
    } catch { setMsg("Não foi possível copiar. Use a exportação CSV."); }
  }

  function exportList() {
    const esc = (v: unknown) => '"' + String(v || "").replace(/^[=+\-@]/, "'$&").replaceAll('"', '""') + '"';
    const rows = [["Nome","Empresa","Instagram","Segmento","Especialidade"],
      ...visible.filter(p => p.aceita_propostas).map(p => [p.nome, p.empresa, p.instagram, p.segmento, p.especialidade])];
    const csv = "\ufeff" + rows.map(r => r.map(esc).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "vdv-contatos.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const btn = (t: Tab) => (tab === t ? "" : "alt");

  return (
    <>
      <header><div>
        <small>VIVER DE VENDAS · DIRETÓRIO INDEPENDENTE</small>
        <h1>VDV | Network Hub</h1>
        <p>Conexões que geram negócios.</p>
      </div></header>

      <main>
        <nav>
          <button className={btn("directory")} onClick={() => go("directory")}>Explorar profissionais</button>
          <button className={btn("register")} onClick={() => go("register")}>Cadastrar meu negócio</button>
          <button className={btn("privacy")} onClick={() => go("privacy")}>Remover cadastro</button>
        </nav>
        <p className="msg" role="status">{msg}</p>

        {tab === "directory" && (
          <section>
            <h2>Encontre sua próxima conexão</h2>
            <p>{people.length} cadastrados · {new Set(people.map(p => p.segmento)).size} segmentos · {visible.length} resultados</p>
            <div className="filters">
              <input placeholder="Nome, empresa ou especialidade" value={q} onChange={e => setQ(e.target.value)} />
              <select value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="">Todos os segmentos</option>
                {areas.map(a => <option key={a}>{a}</option>)}
              </select>
              <input placeholder="Filtrar especialidade" value={special} onChange={e => setSpecial(e.target.value)} />
            </div>
            <label><input type="checkbox" checked={only} onChange={e => setOnly(e.target.checked)} /> Apenas quem aceita propostas comerciais</label>
            <div className="actions">
              <button className="alt" onClick={copyList}>Copiar @ autorizados</button>
              <button className="alt" onClick={exportList}>Exportar CSV autorizado</button>
              <button className="alt" onClick={load}>Atualizar</button>
            </div>
            <div className="grid">
              {visible.length === 0 && <p>Nenhum perfil encontrado.</p>}
              {visible.map(p => (
                <article className="person" key={p.instagram}>
                  <div className="tag">{p.segmento} · {p.especialidade}</div>
                  <h3>{p.nome}</h3>
                  {p.empresa && <p>{p.empresa}</p>}
                  {p.descricao && <p>{p.descricao}</p>}
                  {p.cidade && <p className="muted">{p.cidade}</p>}
                  <p className="muted">{p.aceita_propostas ? "Aceita propostas comerciais" : "Networking sem autorização comercial"}</p>
                  <a className="btn" href={`https://www.instagram.com/${encodeURIComponent(p.instagram)}/`} target="_blank" rel="noopener noreferrer">@{p.instagram}</a>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === "register" && (
          <section>
            <h2>Seu perfil profissional</h2>
            <form onSubmit={save}>
              <label>Nome completo *<input name="name" required maxLength={100} /></label>
              <label>E-mail * <small className="muted">(não será exibido publicamente)</small>
                <input name="email" type="email" required maxLength={150} placeholder="seuemail@exemplo.com" autoComplete="email" />
              </label>
              <label>Empresa ou marca<input name="brand" maxLength={100} /></label>
              <label>Instagram profissional *<input name="ig" placeholder="@seuinstagram" required pattern="@?[A-Za-z0-9._]{1,30}" /></label>
              <label>Segmento *
                <select name="area" required defaultValue="">
                  <option value="">Selecione</option>
                  {areas.map(a => <option key={a}>{a}</option>)}
                </select>
              </label>
              <label>Especialidade *<input name="niche" required placeholder="Ex.: Odontologia" maxLength={100} /></label>
              <label>O que você vende?<textarea name="desc" maxLength={300} /></label>
              <label>Cidade e estado<input name="city" maxLength={100} /></label>
              <label><input name="offers" type="checkbox" /> Aceito receber propostas comerciais e ter meu Instagram incluído em listas exportadas.</label>
              <label><input name="consent" type="checkbox" required /> Autorizo a publicação dos dados acima (exceto o e-mail) para qualquer pessoa com o link. Sei que o link pode circular fora do grupo e posso solicitar a remoção.</label>
              <button disabled={sending}>Publicar cadastro</button>
            </form>
          </section>
        )}

        {tab === "privacy" && (
          <section>
            <h2>Remover meu cadastro</h2>
            <p>Use o código privado recebido ao cadastrar seu perfil.</p>
            <form onSubmit={remove}>
              <label>Instagram<input name="ig" required /></label>
              <label>Código privado<input name="token" required /></label>
              <button>Remover perfil</button>
            </form>
          </section>
        )}
      </main>

      <footer>Iniciativa independente de networking entre participantes. Não é uma plataforma oficial do curso.</footer>
    </>
  );
}

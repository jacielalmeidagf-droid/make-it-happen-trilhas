import { useState } from 'react';
import type { FormEvent } from 'react';

type Tarefa = { id: string; titulo: string; descricao: string; concluida: boolean };
type Filtro = 'Todas' | 'Pendentes' | 'Concluídas';

const chave = 'trilhas.make-it-happen.v1';
const exemplos: Tarefa[] = [
    { id: 'exemplo-1', titulo: 'Revisar o portfólio', descricao: 'Conferir os links dos projetos.', concluida: false },
    { id: 'exemplo-2', titulo: 'Praticar componentes em React', descricao: '', concluida: true },
];

function validarTarefa(tarefa: unknown): tarefa is Tarefa {
    if (typeof tarefa !== 'object' || tarefa === null) return false;
    const item = tarefa as Partial<Tarefa>;
    return typeof item.id === 'string' && typeof item.titulo === 'string'
        && typeof item.descricao === 'string' && typeof item.concluida === 'boolean';
}

function carregarTarefas(): Tarefa[] {
    try {
        const salvo = localStorage.getItem(chave);
        if (salvo === null) return exemplos;
        const dados: unknown = JSON.parse(salvo);
        return Array.isArray(dados) ? dados.filter(validarTarefa) : [];
    } catch {
        return [];
    }
}

type FormularioProps = {
    tarefa?: Tarefa;
    salvar: (titulo: string, descricao: string) => boolean;
    cancelar: () => void;
};

function FormularioTarefa({ tarefa, salvar, cancelar }: FormularioProps) {
    const [erro, alterarErro] = useState('');
    const [titulo, alterarTitulo] = useState(tarefa?.titulo ?? '');
    const [descricao, alterarDescricao] = useState(tarefa?.descricao ?? '');

    function enviar(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        if (titulo.trim().length < 3) {
            alterarErro('O título precisa ter pelo menos três caracteres.');
            evento.currentTarget.querySelector('input')?.focus();
            return;
        }
        const existe = tarefa !== undefined;
        if (salvar(titulo.trim(), descricao.trim()) && !existe) {
            alterarErro('');
            alterarTitulo('');
            alterarDescricao('');
        }
    }

    return <form className="campos painel" onSubmit={enviar} noValidate>
        <h2>{tarefa ? 'Editar tarefa' : 'Nova tarefa'}</h2>
        <label>Título<input aria-invalid={Boolean(erro)} aria-describedby={erro ? 'erro-titulo' : undefined}
            value={titulo} onChange={evento => { alterarTitulo(evento.target.value); alterarErro(''); }} maxLength={90} required /></label>
        {erro && <p id="erro-titulo" className="erro" role="alert">{erro}</p>}
        <label>Descrição<textarea rows={3} value={descricao} onChange={evento => alterarDescricao(evento.target.value)} maxLength={240} /></label>
        <div className="acoes">
            <button className="principal" type="submit">{tarefa ? 'Salvar tarefa' : 'Adicionar tarefa'}</button>
            {tarefa && <button type="button" onClick={cancelar}>Cancelar</button>}
        </div>
    </form>;
}

function ListaTarefas({ tarefas, alternar, editar, excluir }: {
    tarefas: Tarefa[];
    alternar: (id: string) => void;
    editar: (id: string) => void;
    excluir: (id: string) => void;
}) {
    if (tarefas.length === 0) return <p className="vazio">Nenhuma tarefa neste filtro.</p>;
    return <ul className="lista">
        {tarefas.map(tarefa => <li className="item" key={tarefa.id}>
            <label className="linha">
                <input type="checkbox" checked={tarefa.concluida} onChange={() => alternar(tarefa.id)} />
                <strong className={tarefa.concluida ? 'concluida' : ''}>{tarefa.titulo}</strong>
            </label>
            {tarefa.descricao && <p className="nota">{tarefa.descricao}</p>}
            <div className="acoes">
                <button type="button" aria-label={`Editar ${tarefa.titulo}`} onClick={() => editar(tarefa.id)}>Editar</button>
                <button type="button" aria-label={`Excluir ${tarefa.titulo}`} onClick={() => excluir(tarefa.id)}>Excluir</button>
            </div>
        </li>)}
    </ul>;
}

export default function MakeItHappen() {
    const [tarefas, alterarTarefas] = useState(carregarTarefas);
    const [filtro, alterarFiltro] = useState<Filtro>('Todas');
    const [idEmEdicao, alterarEdicao] = useState<string | null>(null);
    const [mensagem, alterarMensagem] = useState('');
    const [erro, alterarErro] = useState('');
    const emEdicao = tarefas.find(tarefa => tarefa.id === idEmEdicao);
    const concluidas = tarefas.filter(tarefa => tarefa.concluida).length;
    const visiveis = tarefas.filter(tarefa => filtro === 'Todas' || tarefa.concluida === (filtro === 'Concluídas'));

    function gravar(novas: Tarefa[], feedback: string) {
        try {
            localStorage.setItem(chave, JSON.stringify(novas));
        } catch {
            alterarErro('O navegador não conseguiu salvar a alteração.');
            return false;
        }
        alterarTarefas(novas);
        alterarErro('');
        alterarMensagem(feedback);
        return true;
    }

    function salvar(titulo: string, descricao: string) {
        if (emEdicao) {
            const sucesso = gravar(tarefas.map(tarefa => tarefa.id === emEdicao.id ? { ...tarefa, titulo, descricao } : tarefa), 'Tarefa atualizada.');
            if (sucesso) alterarEdicao(null);
            return sucesso;
        }
        return gravar([...tarefas, { id: crypto.randomUUID(), titulo, descricao, concluida: false }], 'Tarefa adicionada.');
    }

    return <>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="colunas">
            <FormularioTarefa key={emEdicao?.id ?? 'nova'} tarefa={emEdicao} salvar={salvar} cancelar={() => alterarEdicao(null)} />
            <section className="painel">
                <h2>Minhas tarefas</h2>
                <p className="nota">{concluidas} de {tarefas.length} concluídas</p>
                <div className="barra" aria-label="Filtrar tarefas">
                    {(['Todas', 'Pendentes', 'Concluídas'] as const).map(opcao =>
                        <button type="button" key={opcao} aria-pressed={filtro === opcao} onClick={() => alterarFiltro(opcao)}>{opcao}</button>)}
                </div>
                <ListaTarefas tarefas={visiveis}
                    editar={alterarEdicao}
                    alternar={id => gravar(tarefas.map(tarefa => tarefa.id === id ? { ...tarefa, concluida: !tarefa.concluida } : tarefa), 'Status atualizado.')}
                    excluir={id => {
                        if (gravar(tarefas.filter(tarefa => tarefa.id !== id), 'Tarefa excluída.') && idEmEdicao === id) alterarEdicao(null);
                    }} />
                <p role="status">{mensagem}</p>
            </section>
        </div>
    </>;
}

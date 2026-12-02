
// ======================================
// DRIVEON - CONTROLE DE JORNADAS
// Versão consolidada - MVP + análise
// ======================================

"use strict";

// 1. Elementos da interface
const formulario = document.getElementById("formulario");
const mensagem = document.getElementById("mensagem");
const campoData = document.getElementById("data");

const campoDataInicial = document.getElementById("dataInicial");
const campoDataFinal = document.getElementById("dataFinal");
const campoFiltroPlataforma = document.getElementById("filtroPlataforma");
const botaoLimparFiltros = document.getElementById("limparFiltros");

const moeda = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
});

const numero = new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1
});

const CHAVE_ARMAZENAMENTO = "driveon_jornadas";

// 2. Recuperar dados existentes sem apagar o armazenamento anterior
function carregarJornadas() {
    try {
        const dados = JSON.parse(localStorage.getItem(CHAVE_ARMAZENAMENTO));
        return Array.isArray(dados) ? dados : [];
    } catch (erro) {
        console.error("Não foi possível ler as jornadas salvas:", erro);
        return [];
    }
}

let jornadas = carregarJornadas();

// 3. Data local no formato YYYY-MM-DD
function obterDataLocal() {
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

campoData.value = obterDataLocal();

// 4. Funções auxiliares para compatibilidade dos registros
function valorNumerico(valor) {
    const convertido = Number(valor);
    return Number.isFinite(convertido) ? convertido : 0;
}

function obterDespesas(jornada) {
    const possuiDetalhamento = [
        "combustivel", "alimentacao", "pedagio", "outros"
    ].some((campo) => jornada[campo] !== undefined);

    if (possuiDetalhamento) {
        return valorNumerico(jornada.combustivel) +
            valorNumerico(jornada.alimentacao) +
            valorNumerico(jornada.pedagio) +
            valorNumerico(jornada.outros);
    }

    return valorNumerico(jornada.despesas);
}

function obterQuilometragem(jornada) {
    if (jornada.quilometragem !== undefined) {
        return Math.max(0, valorNumerico(jornada.quilometragem));
    }

    const inicial = valorNumerico(jornada.kmInicial);
    const final = valorNumerico(jornada.kmFinal);
    return Math.max(0, final - inicial);
}

function obterLucro(jornada) {
    return valorNumerico(jornada.ganhos) - obterDespesas(jornada);
}

function formatarData(data) {
    if (!data || !data.includes("-")) return data || "Data não informada";
    const [ano, mes, dia] = data.split("-");
    return `${dia}/${mes}/${ano}`;
}

// 5. Persistência
function salvarJornadas() {
    try {
        localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(jornadas));
        return true;
    } catch (erro) {
        console.error("Não foi possível salvar as jornadas:", erro);
        mensagem.textContent = "Não foi possível salvar. Verifique o espaço disponível no navegador.";
        return false;
    }
}

// 6. Dashboard geral (não é afetado pelos filtros)
function atualizarDashboard() {
    const faturamento = jornadas.reduce(
        (total, jornada) => total + valorNumerico(jornada.ganhos), 0
    );
    const despesas = jornadas.reduce(
        (total, jornada) => total + obterDespesas(jornada), 0
    );
    const quilometragem = jornadas.reduce(
        (total, jornada) => total + obterQuilometragem(jornada), 0
    );

    document.getElementById("faturamento").textContent = moeda.format(faturamento);
    document.getElementById("despesas").textContent = moeda.format(despesas);
    document.getElementById("lucro").textContent = moeda.format(faturamento - despesas);
    document.getElementById("quilometragem").textContent = `${numero.format(quilometragem)} km`;
}

// 7. Aplicar os filtros em um único lugar
function obterJornadasFiltradas() {
    const dataInicial = campoDataInicial.value;
    const dataFinal = campoDataFinal.value;
    const plataforma = campoFiltroPlataforma.value;

    return jornadas.filter((jornada) => {
        const dentroDaDataInicial = !dataInicial || jornada.data >= dataInicial;
        const dentroDaDataFinal = !dataFinal || jornada.data <= dataFinal;
        const plataformaCorreta = plataforma === "todas" || jornada.plataforma === plataforma;

        return dentroDaDataInicial && dentroDaDataFinal && plataformaCorreta;
    });
}

// 8. Histórico
function renderizarHistorico(registros) {
    const lista = document.getElementById("listaJornadas");
    lista.replaceChildren();

    if (registros.length === 0) {
        const aviso = document.createElement("p");
        aviso.className = "estado-vazio";
        aviso.textContent = "Nenhuma jornada encontrada para os filtros selecionados.";
        lista.appendChild(aviso);
        return;
    }

    const jornadasOrdenadas = [...registros].sort((a, b) => {
        if (a.data === b.data) return valorNumerico(b.id) - valorNumerico(a.id);
        return b.data.localeCompare(a.data);
    });

    jornadasOrdenadas.forEach((jornada) => {
        const cartao = document.createElement("article");
        cartao.className = "jornada";

        const topo = document.createElement("div");
        topo.className = "jornada-topo";

        const titulo = document.createElement("strong");
        titulo.textContent = `${formatarData(jornada.data)} — ${jornada.plataforma || "Sem plataforma"}`;

        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "botao-excluir";
        botao.textContent = "Excluir jornada";
        botao.dataset.id = String(jornada.id);
        botao.setAttribute("aria-label", `Excluir jornada de ${formatarData(jornada.data)}`);

        topo.append(titulo, botao);

        const itens = [
            `Faturamento: ${moeda.format(valorNumerico(jornada.ganhos))}`,
            `Despesas: ${moeda.format(obterDespesas(jornada))}`,
            `Resultado: ${moeda.format(obterLucro(jornada))}`,
            `Quilometragem: ${numero.format(obterQuilometragem(jornada))} km`
        ];

        cartao.appendChild(topo);

        itens.forEach((texto) => {
            const paragrafo = document.createElement("p");
            paragrafo.textContent = texto;
            cartao.appendChild(paragrafo);
        });

        lista.appendChild(cartao);
    });
}

// 9. Relatório financeiro do período filtrado
function calcularRelatorio(registros) {
    const faturamentoTotal = registros.reduce(
        (total, jornada) => total + valorNumerico(jornada.ganhos), 0
    );
    const despesasTotal = registros.reduce(
        (total, jornada) => total + obterDespesas(jornada), 0
    );
    const quilometragemTotal = registros.reduce(
        (total, jornada) => total + obterQuilometragem(jornada), 0
    );

    document.getElementById("relatorioFaturamento").textContent = moeda.format(faturamentoTotal);
    document.getElementById("relatorioDespesas").textContent = moeda.format(despesasTotal);
    document.getElementById("relatorioLucro").textContent = moeda.format(faturamentoTotal - despesasTotal);
    document.getElementById("relatorioQuilometragem").textContent = `${numero.format(quilometragemTotal)} km`;
    document.getElementById("relatorioJornadas").textContent = String(registros.length);
}

// 10. Análise de desempenho
function calcularAnalise(registros) {
    const faturamentoTotal = registros.reduce(
        (total, jornada) => total + valorNumerico(jornada.ganhos), 0
    );
    const despesasTotal = registros.reduce(
        (total, jornada) => total + obterDespesas(jornada), 0
    );
    const lucroTotal = faturamentoTotal - despesasTotal;
    const kmTotal = registros.reduce(
        (total, jornada) => total + obterQuilometragem(jornada), 0
    );

    const diasTrabalhados = new Set(
        registros.map((jornada) => jornada.data).filter(Boolean)
    ).size;

    const mediaLucro = registros.length ? lucroTotal / registros.length : 0;
    const mediaFaturamentoDia = diasTrabalhados ? faturamentoTotal / diasTrabalhados : 0;
    const custoPorKm = kmTotal > 0 ? despesasTotal / kmTotal : 0;
    const lucroPorKm = kmTotal > 0 ? lucroTotal / kmTotal : 0;

    document.getElementById("mediaLucroJornada").textContent = moeda.format(mediaLucro);
    document.getElementById("mediaFaturamentoDia").textContent = moeda.format(mediaFaturamentoDia);
    document.getElementById("custoPorKm").textContent = moeda.format(custoPorKm);
    document.getElementById("lucroPorKm").textContent = moeda.format(lucroPorKm);

    renderizarDesempenhoPlataformas(registros);
}

function renderizarDesempenhoPlataformas(registros) {
    const corpo = document.getElementById("tabelaPlataformas");
    corpo.replaceChildren();

    const resumo = new Map();

    registros.forEach((jornada) => {
        const plataforma = jornada.plataforma || "Não informada";

        if (!resumo.has(plataforma)) {
            resumo.set(plataforma, {
                jornadas: 0,
                faturamento: 0,
                despesas: 0
            });
        }

        const dados = resumo.get(plataforma);
        dados.jornadas += 1;
        dados.faturamento += valorNumerico(jornada.ganhos);
        dados.despesas += obterDespesas(jornada);
    });

    if (resumo.size === 0) {
        const linha = document.createElement("tr");
        const celula = document.createElement("td");
        celula.colSpan = 6;
        celula.className = "tabela-vazia";
        celula.textContent = "Nenhuma jornada no período.";
        linha.appendChild(celula);
        corpo.appendChild(linha);
        return;
    }

    const plataformasOrdenadas = [...resumo.entries()].sort((a, b) => {
        const lucroA = a[1].faturamento - a[1].despesas;
        const lucroB = b[1].faturamento - b[1].despesas;
        return lucroB - lucroA;
    });

    plataformasOrdenadas.forEach(([plataforma, dados]) => {
        const lucro = dados.faturamento - dados.despesas;
        const margem = dados.faturamento > 0 ? (lucro / dados.faturamento) * 100 : 0;
        const linha = document.createElement("tr");

        const valores = [
            plataforma,
            String(dados.jornadas),
            moeda.format(dados.faturamento),
            moeda.format(dados.despesas),
            moeda.format(lucro),
            `${margem.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`
        ];

        valores.forEach((valor, indice) => {
            const celula = document.createElement("td");
            celula.textContent = valor;
            if (indice === 4) {
                celula.className = lucro >= 0 ? "resultado-positivo" : "resultado-negativo";
            }
            linha.appendChild(celula);
        });

        corpo.appendChild(linha);
    });
}

// 11. Atualizar todas as áreas dependentes dos dados e dos filtros
function atualizarInterface() {
    atualizarDashboard();

    const registrosFiltrados = obterJornadasFiltradas();
    renderizarHistorico(registrosFiltrados);
    calcularRelatorio(registrosFiltrados);
    calcularAnalise(registrosFiltrados);
}

// 12. Cadastro de jornada
formulario.addEventListener("submit", (event) => {
    event.preventDefault();

    const ganhos = Number(document.getElementById("ganhos").value);
    const combustivel = Number(document.getElementById("combustivel").value || 0);
    const alimentacao = Number(document.getElementById("alimentacao").value || 0);
    const pedagio = Number(document.getElementById("pedagio").value || 0);
    const outros = Number(document.getElementById("outros").value || 0);
    const kmInicial = Number(document.getElementById("kmInicial").value);
    const kmFinal = Number(document.getElementById("kmFinal").value);
    const plataforma = document.getElementById("plataforma").value;
    const data = campoData.value;

    const valores = [ganhos, combustivel, alimentacao, pedagio, outros, kmInicial, kmFinal];
    const valoresValidos = valores.every((valor) => Number.isFinite(valor) && valor >= 0);

    if (!data || !valoresValidos || kmFinal < kmInicial) {
        mensagem.textContent = "Confira a data, os valores e a quilometragem informada.";
        return;
    }

    const despesas = combustivel + alimentacao + pedagio + outros;
    const novaJornada = {
        id: Date.now(),
        data,
        plataforma,
        ganhos,
        despesas,
        combustivel,
        alimentacao,
        pedagio,
        outros,
        kmInicial,
        kmFinal,
        quilometragem: kmFinal - kmInicial
    };

    jornadas.push(novaJornada);

    if (!salvarJornadas()) {
        jornadas.pop();
        return;
    }

    atualizarInterface();
    mensagem.textContent = "Jornada salva com sucesso!";

    formulario.reset();
    campoData.value = data;
    document.getElementById("combustivel").value = 0;
    document.getElementById("alimentacao").value = 0;
    document.getElementById("pedagio").value = 0;
    document.getElementById("outros").value = 0;
});

// 13. Exclusão de jornada
document.getElementById("listaJornadas").addEventListener("click", (event) => {
    const botao = event.target.closest(".botao-excluir");
    if (!botao) return;

    const id = Number(botao.dataset.id);
    const confirmar = window.confirm("Deseja realmente excluir esta jornada?");
    if (!confirmar) return;

    const indice = jornadas.findIndex((jornada) => Number(jornada.id) === id);
    if (indice === -1) return;

    const [jornadaRemovida] = jornadas.splice(indice, 1);

    if (!salvarJornadas()) {
        jornadas.splice(indice, 0, jornadaRemovida);
        return;
    }

    atualizarInterface();
    mensagem.textContent = "Jornada excluída com sucesso!";
});

// 14. Eventos dos filtros
campoDataInicial.addEventListener("change", atualizarInterface);
campoDataFinal.addEventListener("change", atualizarInterface);
campoFiltroPlataforma.addEventListener("change", atualizarInterface);

botaoLimparFiltros.addEventListener("click", () => {
    campoDataInicial.value = "";
    campoDataFinal.value = "";
    campoFiltroPlataforma.value = "todas";
    atualizarInterface();
});

// 15. Inicialização
atualizarInterface();

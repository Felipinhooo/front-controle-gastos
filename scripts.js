/*
  --------------------------------------------------------------------------------------
  Endereço da API (o back-end precisa estar rodando)
  --------------------------------------------------------------------------------------
*/
const urlApi = 'http://127.0.0.1:5000';


/*
  --------------------------------------------------------------------------------------
  Mês que está sendo visto na tela (começa no mês atual)
  --------------------------------------------------------------------------------------
*/
const nomesMeses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho',
                    'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const hoje = new Date();
let mesVisto = hoje.getMonth() + 1;   // getMonth() conta de 0 a 11, por isso o + 1
let anoVisto = hoje.getFullYear();

// Texto do mês visto, por exemplo "Dezembro de 2026"
const textoDoMes = () => {
  return nomesMeses[mesVisto - 1] + ' de ' + anoVisto;
}

// Diz se o mês visto é o mês atual
const ehMesAtual = () => {
  return mesVisto === hoje.getMonth() + 1 && anoVisto === hoje.getFullYear();
}

// Chamada pelas setas: passo -1 volta um mês, passo 1 avança um mês
const mudaMes = (passo) => {
  if (passo > 0 && ehMesAtual()) {
    return;   // não deixa avançar para um mês que ainda não chegou
  }
  mesVisto = mesVisto + passo;
  if (mesVisto > 12) {
    mesVisto = 1;
    anoVisto = anoVisto + 1;
  }
  if (mesVisto < 1) {
    mesVisto = 12;
    anoVisto = anoVisto - 1;
  }
  carregaTudo();
}


/*
  --------------------------------------------------------------------------------------
  Função para carregar todos os dados da tela: categorias, despesas e resumo
  --------------------------------------------------------------------------------------
*/
const carregaTudo = () => {
  document.getElementById('mesResumo').textContent = textoDoMes();
  document.getElementById('mesDespesas').textContent = textoDoMes();
  document.getElementById('botaoProximo').disabled = ehMesAtual();
  getCategorias();
  getDespesas();
  getResumo();
}


/*
  --------------------------------------------------------------------------------------
  Funções de formatação: número em reais e data no padrão brasileiro
  --------------------------------------------------------------------------------------
*/
const formataReais = (valor) => {
  return 'R$ ' + valor.toFixed(2).replace('.', ',');
}

const formataData = (dataIso) => {
  // '2026-12-05' vira '05/12/2026'
  const partes = dataIso.split('-');
  return partes[2] + '/' + partes[1] + '/' + partes[0];
}


/*
  --------------------------------------------------------------------------------------
  CATEGORIAS
  --------------------------------------------------------------------------------------
*/

// Busca as categorias na API (GET /categorias) e preenche a tabela e o select
const getCategorias = () => {
  let url = urlApi + '/categorias';
  fetch(url, {
    method: 'get',
  })
    .then((response) => response.json())
    .then((data) => {
      limpaTabela('tabelaCategorias');
      let select = document.getElementById('categoriaDespesa');
      select.innerHTML = '';
      data.categorias.forEach(categoria => {
        insereLinhaCategoria(categoria);
        adicionaOpcao(select, categoria);
      });
    })
    .catch((error) => {
      console.error('Error:', error);
      alert('Não foi possível falar com a API. Ela está ligada?');
    });
}

// Envia uma nova categoria para a API (POST /categoria)
const postCategoria = (nome, limite) => {
  const formData = new FormData();
  formData.append('nome', nome);
  if (limite !== '') {
    formData.append('limite', limite);
  }

  let url = urlApi + '/categoria';
  fetch(url, {
    method: 'post',
    body: formData
  })
    .then((response) => {
      if (response.ok) {
        alert('Categoria adicionada!');
        carregaTudo();
      } else {
        // a API devolve {"mensagem": "..."} explicando o erro
        response.json().then((data) => alert(data.mensagem || 'Dados inválidos'));
      }
    })
    .catch((error) => {
      console.error('Error:', error);
    });
}

// Remove uma categoria na API (DELETE /categoria?id=...)
const deleteCategoria = (id) => {
  let url = urlApi + '/categoria?id=' + id;
  fetch(url, {
    method: 'delete'
  })
    .then((response) => response.json())
    .then(() => carregaTudo())
    .catch((error) => {
      console.error('Error:', error);
    });
}

// Chamada pelo botão "Adicionar" das categorias: confere os campos e envia
const novaCategoria = () => {
  let nome = document.getElementById('nomeCategoria').value.trim();
  let limite = document.getElementById('limiteCategoria').value;

  if (nome === '') {
    alert('Escreva o nome da categoria!');
  } else if (limite !== '' && Number(limite) <= 0) {
    alert('O limite precisa ser maior que zero!');
  } else {
    postCategoria(nome, limite);
    document.getElementById('nomeCategoria').value = '';
    document.getElementById('limiteCategoria').value = '';
  }
}

// Cria uma linha na tabela de categorias
const insereLinhaCategoria = (categoria) => {
  let tabela = document.getElementById('tabelaCategorias');
  let linha = tabela.insertRow();

  let limite = categoria.limite ? formataReais(categoria.limite) : 'sem limite';
  let celulas = [categoria.nome, limite, categoria.total_despesas];
  for (let i = 0; i < celulas.length; i++) {
    let celula = linha.insertCell(i);
    celula.textContent = celulas[i];
  }

  insereBotaoRemover(linha.insertCell(-1), () => {
    let aviso = 'Remover a categoria "' + categoria.nome + '"?';
    if (categoria.total_despesas > 0) {
      aviso += ' As ' + categoria.total_despesas + ' despesas dela também serão apagadas.';
    }
    if (confirm(aviso)) {
      deleteCategoria(categoria.id);
    }
  });
}

// Adiciona uma categoria como opção no select do formulário de despesas
const adicionaOpcao = (select, categoria) => {
  let opcao = document.createElement('option');
  opcao.value = categoria.id;
  opcao.textContent = categoria.nome;
  select.appendChild(opcao);
}


/*
  --------------------------------------------------------------------------------------
  DESPESAS
  --------------------------------------------------------------------------------------
*/

// Busca as despesas do mês visto e mostra em cartões agrupados por dia
const getDespesas = () => {
  let url = urlApi + '/despesas?mes=' + mesVisto + '&ano=' + anoVisto;
  fetch(url, {
    method: 'get',
  })
    .then((response) => response.json())
    .then((data) => {
      let lista = document.getElementById('listaDespesas');
      lista.innerHTML = '';
      if (data.despesas.length === 0) {
        lista.textContent = 'Nenhuma despesa neste mês.';
      }
      let diaAnterior = '';
      let grupo;
      data.despesas.forEach(despesa => {
        // a API já manda as despesas ordenadas por data: abre um grupo novo quando o dia muda
        if (despesa.data !== diaAnterior) {
          diaAnterior = despesa.data;
          let titulo = document.createElement('h3');
          titulo.className = 'dia';
          titulo.textContent = formataData(despesa.data);
          grupo = document.createElement('div');
          grupo.className = 'grupoDia';
          lista.append(titulo, grupo);
        }
        grupo.appendChild(criaCartaoDespesa(despesa));
      });
    })
    .catch((error) => {
      console.error('Error:', error);
    });
}

// Envia uma nova despesa para a API (POST /despesa)
const postDespesa = (descricao, valor, data, categoriaId) => {
  const formData = new FormData();
  formData.append('descricao', descricao);
  formData.append('valor', valor);
  formData.append('data', data);
  formData.append('categoria_id', categoriaId);

  let url = urlApi + '/despesa';
  fetch(url, {
    method: 'post',
    body: formData
  })
    .then((response) => {
      if (response.ok) {
        alert('Despesa adicionada!');
        // mostra o mês da despesa nova ('2026-11-20' -> mês 11, ano 2026)
        mesVisto = Number(data.slice(5, 7));
        anoVisto = Number(data.slice(0, 4));
        carregaTudo();
      } else {
        response.json().then((data) => alert(data.mensagem || 'Dados inválidos'));
      }
    })
    .catch((error) => {
      console.error('Error:', error);
    });
}

// Remove uma despesa na API (DELETE /despesa?id=...)
const deleteDespesa = (id) => {
  let url = urlApi + '/despesa?id=' + id;
  fetch(url, {
    method: 'delete'
  })
    .then((response) => response.json())
    .then(() => carregaTudo())
    .catch((error) => {
      console.error('Error:', error);
    });
}

// Chamada pelo botão "Adicionar" das despesas: confere os campos e envia
const novaDespesa = () => {
  let descricao = document.getElementById('descricaoDespesa').value.trim();
  let valor = document.getElementById('valorDespesa').value;
  let data = document.getElementById('dataDespesa').value;
  let categoriaId = document.getElementById('categoriaDespesa').value;

  if (descricao === '' || valor === '' || data === '') {
    alert('Preencha descrição, valor e data!');
  } else if (Number(valor) <= 0) {
    alert('O valor precisa ser maior que zero!');
  } else if (categoriaId === '') {
    alert('Cadastre uma categoria antes de lançar despesas!');
  } else {
    postDespesa(descricao, valor, data, categoriaId);
    document.getElementById('descricaoDespesa').value = '';
    document.getElementById('valorDespesa').value = '';
  }
}

// Monta o cartão de uma despesa: descrição, categoria, valor e botão ×
const criaCartaoDespesa = (despesa) => {
  let cartao = document.createElement('div');
  cartao.className = 'cartaoDespesa';

  let descricao = document.createElement('strong');
  descricao.textContent = despesa.descricao;
  let categoria = document.createElement('span');
  categoria.className = 'categoriaDespesa';
  categoria.textContent = despesa.categoria_nome;
  let valor = document.createElement('span');
  valor.className = 'valorDespesa';
  valor.textContent = formataReais(despesa.valor);

  cartao.append(descricao, categoria, valor);
  insereBotaoRemover(cartao, () => {
    if (confirm('Remover a despesa "' + despesa.descricao + '"?')) {
      deleteDespesa(despesa.id);
    }
  });
  return cartao;
}


/*
  --------------------------------------------------------------------------------------
  RESUMO DO MÊS
  --------------------------------------------------------------------------------------
*/

// Busca o resumo do mês visto na API (GET /resumo?mes=...&ano=...) e desenha um cartão por categoria
const getResumo = () => {
  let url = urlApi + '/resumo?mes=' + mesVisto + '&ano=' + anoVisto;
  fetch(url, {
    method: 'get',
  })
    .then((response) => response.json())
    .then((data) => {
      document.getElementById('totalMes').textContent = formataReais(data.total);

      let area = document.getElementById('cartoesResumo');
      area.innerHTML = '';
      data.categorias.forEach(item => area.appendChild(criaCartao(item)));
    })
    .catch((error) => {
      console.error('Error:', error);
    });
}

// Monta o cartão de uma categoria: nome, gasto, limite e barra de progresso
const criaCartao = (item) => {
  let cartao = document.createElement('div');
  // a classe muda a cor do cartão conforme a situação devolvida pela API
  const classes = { 'ok': 'ok', 'atenção': 'atencao', 'estourado': 'estourado', 'sem limite': 'sem-limite' };
  cartao.className = 'cartao ' + classes[item.situacao];

  let titulo = document.createElement('h3');
  titulo.textContent = item.nome;

  let gasto = document.createElement('p');
  gasto.className = 'gasto';
  gasto.textContent = formataReais(item.gasto);

  let detalhe = document.createElement('p');
  if (item.limite) {
    detalhe.textContent = String(item.percentual).replace('.', ',') + '% de ' + formataReais(item.limite);
  } else {
    detalhe.textContent = 'sem limite definido';
  }

  let barra = document.createElement('div');
  barra.className = 'barra';
  let preenchido = document.createElement('div');
  preenchido.className = 'preenchido';
  // a barra para em 100%, mesmo quando o limite foi estourado
  preenchido.style.width = Math.min(item.percentual || 0, 100) + '%';
  barra.appendChild(preenchido);

  let etiqueta = document.createElement('span');
  etiqueta.className = 'etiqueta';
  etiqueta.textContent = item.situacao;

  cartao.append(titulo, etiqueta, gasto, detalhe, barra);
  return cartao;
}


/*
  --------------------------------------------------------------------------------------
  Funções de apoio para as tabelas
  --------------------------------------------------------------------------------------
*/

// Apaga todas as linhas da tabela, menos a primeira (o cabeçalho)
const limpaTabela = (idTabela) => {
  let tabela = document.getElementById(idTabela);
  while (tabela.rows.length > 1) {
    tabela.deleteRow(1);
  }
}

// Coloca um botão "×" na célula; ao clicar, executa a função recebida
const insereBotaoRemover = (celula, aoClicar) => {
  let botao = document.createElement('button');
  botao.className = 'botaoRemover';
  botao.textContent = '\u00D7';
  botao.title = 'Remover';
  botao.onclick = aoClicar;
  celula.appendChild(botao);
}


/*
  --------------------------------------------------------------------------------------
  Ao abrir a página: data de hoje no formulário e carga dos dados
  --------------------------------------------------------------------------------------
*/
const mesHoje = String(hoje.getMonth() + 1).padStart(2, '0');
const diaHoje = String(hoje.getDate()).padStart(2, '0');
document.getElementById('dataDespesa').value = hoje.getFullYear() + '-' + mesHoje + '-' + diaHoje;
carregaTudo();

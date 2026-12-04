import PainelBI from "../../components/bi/PainelBI";
import { useEffect, useState } from 'react';
import './Estoque.css';
import logoHope from '../../assets/logo_login.png';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333';

function Estoque() {
  const navigate = useNavigate();
  const [produtos, setProdutos] = useState([]);
  
async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token
        ? {
            Authorization: `Bearer ${token}`
          }
        : {}),
      ...(options.headers || {})
    }
  });

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(
      data?.mensagem ||
        data?.message ||
        data?.erro ||
        'Erro ao realizar operação.'
    );
  }

  return data;
}

function normalizarProduto(produto) {
  return {
    id: produto.produto_id,
    nome: produto.produto_nome ?? '',
    descricao: produto.produto_descricao ?? '',
    categoria: produto.produto_categoria ?? 'Sem categoria',
    quantidade: Number(produto.produto_est_atual ?? 0),
    precoCompra: Number(produto.produto_custo ?? 0),
    precoVenda: Number(produto.produto_preco ?? 0),
    estoqueMinimo: Number(produto.produto_est_minimo ?? 0),
    imagem: produto.produto_imagem
      ? `${API_URL}/public/produtos/${produto.produto_imagem}`
      : null
  };
}

async function carregarProdutos() {
  try {
     setCarregando(true);

    const resposta = await request('/produtos');

    const lista = Array.isArray(resposta)
      ? resposta
      : Array.isArray(resposta?.dados)
        ? resposta.dados
        : Array.isArray(resposta?.produtos)
          ? resposta.produtos
          : [];

    setProdutos(lista.map(normalizarProduto));
  } catch (error) {
    console.error('Erro ao carregar produtos:', error);

    alert(
      error.message ||
        'Não foi possível carregar os produtos.'
    );
  }finally {
    setCarregando(false);
  }
}

useEffect(() => {
  carregarProdutos();
}, []);

  // ========================================
  // PRODUTOS
  // ========================================

  const [carregando, setCarregando] = useState(true);

  // ========================================
  // ESTADOS
  // ========================================

  const [busca, setBusca] = useState('');

  const [categoriaFiltro, setCategoriaFiltro] =
    useState('Todas');

  const [modalProduto, setModalProduto] =
    useState(false);

  const [modalMovimentacao, setModalMovimentacao] =
    useState(false);

  const [produtoSelecionado, setProdutoSelecionado] =
    useState(null);

  const [tipoMovimentacao, setTipoMovimentacao] =
    useState('entrada');

  // ========================================
  // FORMULÁRIO PRODUTO
  // ========================================

  const [produtoForm, setProdutoForm] = useState({
    nome: '',
    descricao: '',
    categoria: '',
    quantidade: '',
    precoCompra: '',
    precoVenda: '',
    estoqueMinimo: ''
  });

  // ========================================
  // FORMULÁRIO MOVIMENTAÇÃO
  // ========================================

  const [movimentacaoForm, setMovimentacaoForm] =
    useState({
      quantidade: '',
      motivo: ''
    });

  // ========================================
  // ALTERAR FORMULÁRIO
  // ========================================

  function alterarProduto(event) {

    const { name, value } = event.target;

    setProdutoForm({
      ...produtoForm,
      [name]: value
    });
  }

  function alterarMovimentacao(event) {

    const { name, value } = event.target;

    setMovimentacaoForm({
      ...movimentacaoForm,
      [name]: value
    });
  }

  // ========================================
  // CADASTRAR PRODUTO
  // ========================================

  async function cadastrarProduto(event) {
  event.preventDefault();

  try {
    const quantidade = Number(produtoForm.quantidade);
    const precoCompra = Number(produtoForm.precoCompra);
    const precoVenda = Number(produtoForm.precoVenda);
    const estoqueMinimo = Number(produtoForm.estoqueMinimo);

    await request('/produtos', {
      method: 'POST',

      body: JSON.stringify({
        nome: produtoForm.nome,
        descricao: produtoForm.descricao,
        categoria: produtoForm.categoria,
        quantidade,
        custo: precoCompra,
        preco: precoVenda,
        estoqueMinimo
      })
    });

    await carregarProdutos();

    setProdutoForm({
      nome: '',
      descricao: '',
      categoria: '',
      quantidade: '',
      precoCompra: '',
      precoVenda: '',
      estoqueMinimo: ''
    });

    setModalProduto(false);

    alert('Produto cadastrado com sucesso!');
  } catch (error) {
    console.error('Erro ao cadastrar produto:', error);

    alert(
      error.message ||
        'Não foi possível cadastrar o produto.'
    );
  }
}

  // ========================================
  // MOVIMENTAÇÃO
  // ========================================

 async function registrarMovimentacao(event) {
  event.preventDefault();

  const quantidade = Number(
    movimentacaoForm.quantidade
  );

  if (!quantidade || quantidade <= 0) {
    alert('Informe uma quantidade válida.');
    return;
  }

  if (!produtoSelecionado) {
    return;
  }

  if (
    tipoMovimentacao === 'saida' &&
    quantidade > produtoSelecionado.quantidade
  ) {
    alert(
      'A quantidade de saída não pode ser maior que o estoque.'
    );
    return;
  }

  try {
    await request(
      `/produtos/${produtoSelecionado.id}/estoque/${tipoMovimentacao}`,
      {
        method: 'POST',

        body: JSON.stringify({
          tipo: tipoMovimentacao,
          quantidade,
          motivo: movimentacaoForm.motivo
        })
      }
    );

    await carregarProdutos();

    setMovimentacaoForm({
      quantidade: '',
      motivo: ''
    });

    setModalMovimentacao(false);
    setProdutoSelecionado(null);

    alert(
      tipoMovimentacao === 'entrada'
        ? 'Entrada registrada com sucesso!'
        : 'Saída registrada com sucesso!'
    );
  } catch (error) {
    console.error(
      'Erro ao registrar movimentação:',
      error
    );

    alert(
      error.message ||
        'Não foi possível registrar a movimentação.'
    );
  }
}

  // ========================================
  // EXCLUIR PRODUTO
  // ========================================

  async function excluirProduto(produto) {
    const confirmou = window.confirm(
      `Excluir o produto "${produto.nome}"?\n\nEssa ação não pode ser desfeita.`
    );

    if (!confirmou) {
      return;
    }

    try {
      await request(`/produtos/${produto.id}`, {
        method: 'DELETE'
      });

      setProdutos((produtosAtuais) =>
        produtosAtuais.filter((item) => item.id !== produto.id)
      );
    } catch (error) {
      console.error('Erro ao excluir produto:', error);

      alert(
        error.message ||
          'Não foi possível excluir o produto.'
      );
    }
  }

  // ========================================
  // ABRIR MOVIMENTAÇÃO
  // ========================================

  function abrirMovimentacao(produto) {

    setProdutoSelecionado(produto);

    setTipoMovimentacao('entrada');

    setMovimentacaoForm({
      quantidade: '',
      motivo: ''
    });

    setModalMovimentacao(true);
  }

  // ========================================
  // STATUS
  // ========================================

  function obterStatus(produto) {

    if (produto.quantidade === 0) {
      return 'Esgotado';
    }

    if (produto.quantidade <= produto.estoqueMinimo) {
      return 'Baixo';
    }

    return 'Normal';
  }

  // ========================================
  // FILTRO
  // ========================================

  const produtosFiltrados = produtos.filter(
    (produto) => {

      const correspondeBusca =
        produto.nome
          .toLowerCase()
          .includes(busca.toLowerCase());

      const correspondeCategoria =
        categoriaFiltro === 'Todas' ||
        produto.categoria === categoriaFiltro;

      return (
        correspondeBusca &&
        correspondeCategoria
      );
    }
  );

  // ========================================
  // CATEGORIAS
  // ========================================

  const categorias = [
    'Todas',
    ...new Set(
      produtos.map(
        (produto) => produto.categoria
      )
    )
  ];

  // ========================================
  // ESTATÍSTICAS
  // ========================================

  const totalProdutos =
    produtos.length;

  const produtosBaixos =
    produtos.filter(
      (produto) =>
        produto.quantidade <=
        produto.estoqueMinimo
    ).length;

  const produtosEsgotados =
    produtos.filter(
      (produto) =>
        produto.quantidade === 0
    ).length;

  const valorEstoque =
    produtos.reduce(
      (total, produto) =>
        total +
        produto.quantidade *
        produto.precoCompra,
      0
    );

  // ========================================
  // FORMATAR VALOR
  // ========================================

  function formatarMoeda(valor) {

    return valor.toLocaleString(
      'pt-BR',
      {
        style: 'currency',
        currency: 'BRL'
      }
    );
  }

  // ========================================
  // RETURN
  // ========================================

  return (

    <main className="estoque-page">

      {/* ========================================
          HEADER
      ======================================== */}

      <header className="estoque-header">

        <div className="header-logo">

          <img
            src={logoHope}
            alt="Hope Barbearia"
          />

        </div>

        <div className="header-title">

          <h1>
            Estoque
          </h1>

          <p>
            Controle de produtos e movimentações
          </p>

        </div>

        <div className="header-user">

          <button className="user-button">

            <div className="user-avatar">
              B
            </div>

            <div className="user-info">

              <strong>
                Barbeiro
              </strong>

              <span>
                Minha conta
              </span>

            </div>

            <span className="user-arrow">
              ⌄
            </span>

          </button>

        </div>

      </header>


      {/* ========================================
          CONTEÚDO
      ======================================== */}

      <section className="estoque-content">

        {/* TÍTULO */}

        <div className="page-heading">

          <button
    type="button"
    className="btn-novo-produto"
    onClick={() => navigate('/CadastroProduto')}
>
    + Cadastrar Produto
</button>

          <div>

            <span className="heading-label">
              CONTROLE DE ESTOQUE
            </span>

            <h2>
              Produtos
            </h2>

            <p>
              Gerencie seus produtos e acompanhe
              o estoque da barbearia.
            </p>

          </div>

        </div>


        {/* ========================================
            CARDS DE RESUMO
        ======================================== */}

        <div className="estoque-stats">

          <div className="stat-card">

            <div className="stat-icon">
              📦
            </div>

            <div>

              <span>
                Total de produtos
              </span>

              <strong>
                {totalProdutos}
              </strong>

            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon warning">
              ⚠
            </div>

            <div>

              <span>
                Estoque baixo
              </span>

              <strong>
                {produtosBaixos}
              </strong>

            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon danger">
              !
            </div>

            <div>

              <span>
                Esgotados
              </span>

              <strong>
                {produtosEsgotados}
              </strong>

            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon">
              R$
            </div>

            <div>

              <span>
                Valor em estoque
              </span>

              <strong>
                {formatarMoeda(valorEstoque)}
              </strong>

            </div>

          </div>

        </div>


        {/* ========================================
            LISTA DE PRODUTOS
        ======================================== */}

        <section className="products-card">

          <div className="products-header">

            <div>

              <h3>
                Produtos cadastrados
              </h3>

              <p>
                Consulte e atualize o estoque.
              </p>

            </div>

            <div className="products-filters">

              <div className="search-box">

                <span>
                  ⌕
                </span>

                <input
                  type="text"
                  placeholder="Buscar produto..."
                  value={busca}
                  onChange={(event) =>
                    setBusca(event.target.value)
                  }
                />

              </div>

              <select
                value={categoriaFiltro}
                onChange={(event) =>
                  setCategoriaFiltro(
                    event.target.value
                  )
                }
              >

                {categorias.map(
                  (categoria) => (
                    <option
                      key={categoria}
                      value={categoria}
                    >
                      {categoria}
                    </option>
                  )
                )}

              </select>

            </div>

          </div>


          {/* TABELA */}

          <div className="table-wrapper">

            <table>

              <thead>

                <tr>

                  <th>
                    Produto
                  </th>

                  <th>
                    Categoria
                  </th>

                  <th>
                    Quantidade
                  </th>

                  <th>
                    Preço
                  </th>

                  <th>
                    Estoque mínimo
                  </th>

                  <th>
                    Status
                  </th>

                  <th>
                    Ações
                  </th>

                </tr>

              </thead>

    <tbody>

      {carregando ? (

        <tr>
          <td
            colSpan="7"
            className="empty-table"
        >
            Carregando produtos...
      </td>
    </tr>

  ) : produtosFiltrados.length === 0 ? (

    <tr>
      <td
        colSpan="7"
        className="empty-table"
      >
        Nenhum produto encontrado.
      </td>
    </tr>

  ) : (

    produtosFiltrados.map(
      (produto) => {

        const status = obterStatus(produto);

        return (
          <tr key={produto.id}>

                          <td>

                            <div className="product-name">

                              <div className="product-icon">
                                {produto.imagem ? (
                                  <img
                                    src={produto.imagem}
                                    alt={produto.nome}
                                    style={{
                                      width: '100%',
                                      height: '100%',
                                      objectFit: 'cover',
                                      borderRadius: 'inherit'
                                    }}
                                  />
                                ) : (
                                  '📦'
                                )}
                              </div>

                              <div>

                                <strong>
                                  {produto.nome}
                                </strong>

                                <span>
                                  {produto.descricao}
                                </span>

                              </div>

                            </div>

                          </td>

                          <td>
                            {produto.categoria}
                          </td>

                          <td>

                            <strong className="quantity">
                              {produto.quantidade}
                            </strong>

                          </td>

                          <td>

                            <strong>
                              {formatarMoeda(
                                produto.precoVenda
                              )}
                            </strong>

                          </td>

                          <td>

                            {produto.estoqueMinimo}

                          </td>

                          <td>

                            <span
                              className={`status ${status.toLowerCase()}`}
                            >
                              {status}
                            </span>

                          </td>

                          <td>

                            <div className="table-actions">

                              <button
                                className="btn-movimentar"
                                onClick={() =>
                                  abrirMovimentacao(
                                    produto
                                  )
                                }
                              >
                                Movimentar
                              </button>

                              <button
                                className="btn-excluir"
                                onClick={() =>
                                  excluirProduto(
                                    produto
                                  )
                                }
                              >
                                Excluir
                              </button>

                            </div>

                          </td>

                        </tr>

                      );

                    }
                  )

                )}

              </tbody>

            </table>

          </div>

        </section>

      </section>


      {/* ========================================
          MODAL — NOVO PRODUTO
      ======================================== */}

      {modalProduto && (

        <div
          className="modal-overlay"
          onClick={() =>
            setModalProduto(false)
          }
        >

          <div
            className="modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <button
              className="modal-close"
              onClick={() =>
                setModalProduto(false)
              }
            >
              ×
            </button>

            <div className="modal-icon">
              +
            </div>

            <h3>
              Cadastrar produto
            </h3>

            <p>
              Adicione um novo produto ao estoque.
            </p>


            <form
              onSubmit={cadastrarProduto}
              className="product-form"
            >

              <div className="form-group">

                <label>
                  Nome
                </label>

                <input
                  type="text"
                  name="nome"
                  placeholder="Nome do produto"
                  value={produtoForm.nome}
                  onChange={alterarProduto}
                  required
                />

              </div>


              <div className="form-group">

                <label>
                  Descrição
                </label>

                <input
                  type="text"
                  name="descricao"
                  placeholder="Descrição do produto"
                  value={produtoForm.descricao}
                  onChange={alterarProduto}
                />

              </div>


              <div className="form-group">

                <label>
                  Categoria
                </label>

                <select
                  name="categoria"
                  value={produtoForm.categoria}
                  onChange={alterarProduto}
                  required
                >

                  <option value="">
                    Selecione uma categoria
                  </option>

                  <option value="Finalização">
                    Finalização
                  </option>

                  <option value="Higiene">
                    Higiene
                  </option>

                  <option value="Barba">
                    Barba
                  </option>

                  <option value="Acessórios">
                    Acessórios
                  </option>

                </select>

              </div>


              <div className="form-row">

                <div className="form-group">

                  <label>
                    Quantidade
                  </label>

                  <input
                    type="number"
                    name="quantidade"
                    min="0"
                    placeholder="0"
                    value={produtoForm.quantidade}
                    onChange={alterarProduto}
                    required
                  />

                </div>


                <div className="form-group">

                  <label>
                    Estoque mínimo
                  </label>

                  <input
                    type="number"
                    name="estoqueMinimo"
                    min="0"
                    placeholder="0"
                    value={produtoForm.estoqueMinimo}
                    onChange={alterarProduto}
                    required
                  />

                </div>

              </div>


              <div className="form-row">

                <div className="form-group">

                  <label>
                    Preço de compra
                  </label>

                  <input
                    type="number"
                    name="precoCompra"
                    min="0"
                    step="0.01"
                    placeholder="R$ 0,00"
                    value={produtoForm.precoCompra}
                    onChange={alterarProduto}
                    required
                  />

                </div>


                <div className="form-group">

                  <label>
                    Preço de venda
                  </label>

                  <input
                    type="number"
                    name="precoVenda"
                    min="0"
                    step="0.01"
                    placeholder="R$ 0,00"
                    value={produtoForm.precoVenda}
                    onChange={alterarProduto}
                    required
                  />

                </div>

              </div>


              <div className="modal-actions">

                <button
                  type="button"
                  className="btn-modal-secondary"
                  onClick={() =>
                    setModalProduto(false)
                  }
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-modal-primary"
                >
                  Cadastrar produto
                </button>

              </div>

            </form>

          </div>

        </div>

      )}


      {/* ========================================
          MODAL — MOVIMENTAÇÃO
      ======================================== */}

      {modalMovimentacao && produtoSelecionado && (

        <div
          className="modal-overlay"
          onClick={() =>
            setModalMovimentacao(false)
          }
        >

          <div
            className="modal modal-movimentacao"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <button
              className="modal-close"
              onClick={() =>
                setModalMovimentacao(false)
              }
            >
              ×
            </button>

            <div className="modal-icon">
              ⇅
            </div>

            <h3>
              Movimentar estoque
            </h3>

            <p>
              Produto: <strong>
                {produtoSelecionado.nome}
              </strong>
            </p>


            <div className="current-stock">

              <span>
                Estoque atual
              </span>

              <strong>
                {produtoSelecionado.quantidade}
                {' '}
                unidades
              </strong>

            </div>


            <form
              onSubmit={registrarMovimentacao}
              className="product-form"
            >

              <div className="movement-type">

                <button
                  type="button"
                  className={
                    tipoMovimentacao === 'entrada'
                      ? 'active'
                      : ''
                  }
                  onClick={() =>
                    setTipoMovimentacao('entrada')
                  }
                >
                  Entrada
                </button>

                <button
                  type="button"
                  className={
                    tipoMovimentacao === 'saida'
                      ? 'active'
                      : ''
                  }
                  onClick={() =>
                    setTipoMovimentacao('saida')
                  }
                >
                  Saída
                </button>

              </div>


              <div className="form-group">

                <label>
                  Quantidade
                </label>

                <input
                  type="number"
                  name="quantidade"
                  min="1"
                  placeholder="Informe a quantidade"
                  value={
                    movimentacaoForm.quantidade
                  }
                  onChange={
                    alterarMovimentacao
                  }
                  required
                />

              </div>


              <div className="form-group">

                <label>
                  Motivo
                </label>

                <input
                  type="text"
                  name="motivo"
                  placeholder="Ex: Compra de produtos"
                  value={
                    movimentacaoForm.motivo
                  }
                  onChange={
                    alterarMovimentacao
                  }
                  required
                />

              </div>


              <div className="modal-actions">

                <button
                  type="button"
                  className="btn-modal-secondary"
                  onClick={() =>
                    setModalMovimentacao(false)
                  }
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-modal-primary"
                >
                  Registrar movimentação
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    <PainelBI pagina="produtos" />
        </main>
  );
}

export default Estoque;
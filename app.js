Claro! ❤️ Editei seu `app.js` para que a página principal também mostre os **Itens necessários**, com quantidade arrecadada, meta total e porcentagem de progresso.

Mantive seus itens do inventário e a chave do Supabase exatamente como você enviou. Substitua todo o conteúdo do `app.js` por este:

```

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://yomzkrmisaeiglszdxgr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_NuCUO8-KRxkHxVM_wIenLg_d3wg89cO';

const seed = [{"name":"Saco de Estopa","quantity":682,"capacity":1500,"category":"Construção e mineração"},{"name":"Pedra de Rocha","quantity":843,"capacity":1500,"category":"Construção e mineração"},{"name":"Quartzo","quantity":1000,"capacity":1500,"category":"Construção e mineração"},{"name":"Terra Preta","quantity":1000,"capacity":1500,"category":"Construção e mineração"},{"name":"Madeira de Forja","quantity":976,"capacity":1500,"category":"Construção e mineração"},{"name":"Tiras Metálicas","quantity":464,"capacity":1000,"category":"Construção e mineração"},{"name":"Lingote de Aço Fundido","quantity":600,"capacity":1000,"category":"Construção e mineração"},{"name":"Madeira Reforçada","quantity":120,"capacity":1000,"category":"Construção e mineração"},{"name":"Liga Metálica","quantity":28,"capacity":1000,"category":"Construção e mineração"},{"name":"Frasco de Vidro","quantity":522,"capacity":1000,"category":"Construção e mineração"},{"name":"Água Filtrada","quantity":546,"capacity":1500,"category":"Produção e alimentação"},{"name":"Polpa de Pêssego","quantity":512,"capacity":1500,"category":"Produção e alimentação"},{"name":"Álcool de Alambique","quantity":941,"capacity":1500,"category":"Produção e alimentação"},{"name":"Gemada","quantity":746,"capacity":1500,"category":"Produção e alimentação"},{"name":"Mel","quantity":1044,"capacity":1500,"category":"Produção e alimentação"},{"name":"Óleo de Milho","quantity":1262,"capacity":1500,"category":"Produção e alimentação"},{"name":"Polpa de Maçã","quantity":96,"capacity":1500,"category":"Produção e alimentação"},{"name":"Polpa de Amora","quantity":430,"capacity":1500,"category":"Produção e alimentação"},{"name":"Xarope de Cana","quantity":861,"capacity":1500,"category":"Produção e alimentação"},{"name":"Polpa de Morango","quantity":504,"capacity":1500,"category":"Produção e alimentação"},{"name":"Levedura","quantity":1004,"capacity":1500,"category":"Produção e alimentação"},{"name":"Manteiga","quantity":732,"capacity":1000,"category":"Produção e alimentação"},{"name":"Açúcar Cristal","quantity":523,"capacity":1500,"category":"Produção e alimentação"},{"name":"Tempero de Ervas Finas","quantity":965,"capacity":1500,"category":"Produção e alimentação"},{"name":"Veneno de Cobra","quantity":225,"capacity":1000,"category":"Especiais"},{"name":"Sangue de Lobo","quantity":940,"capacity":1500,"category":"Especiais"},{"name":"Alaska Ginseng","quantity":200,"capacity":2000,"category":"Especiais"},{"name":"Carne de Caça Vermelha - Média","quantity":223,"capacity":2000,"category":"Especiais"},{"name":"Carne de Caça Vermelha - Grande","quantity":1403,"capacity":2000,"category":"Especiais"},{"name":"Pele de cervo","quantity":0,"capacity":500,"category":"Reposição do Baú"},{"name":"Pele de Cobra d'água","quantity":0,"capacity":500,"category":"Reposição do Baú"},{"name":"Balde com Água suja","quantity":0,"capacity":500,"category":"Reposição do Baú"},{"name":"Algodão","quantity":0,"capacity":200,"category":"Reposição do Baú"},{"name":"Sal grosso","quantity":18,"capacity":500,"category":"Reposição do Baú"},{"name":"Pena","quantity":400,"capacity":1000,"category":"Reposição do Baú"},{"name":"Chifre de uapiti","quantity":102,"capacity":500,"category":"Reposição do Baú"},{"name":"Lixa universal","quantity":200,"capacity":500,"category":"Reposição do Baú"},{"name":"Sebo de carneiro","quantity":202,"capacity":500,"category":"Reposição do Baú"},{"name":"Raiz de Ginseng","quantity":1020,"capacity":2000,"category":"Reposição do Baú"}];

const supabase = SUPABASE_URL && SUPABASE_ANON_KEY
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

let data = seed.map((x, i) => ({...x, id: i + 1}));
let currentUser = null, role = null;

const $ = id => document.getElementById(id);
const fmt = n => Number(n).toLocaleString('pt-BR');

function message(s) {
  $('message').textContent = s;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function render() {
  const categories = [...new Set(data.map(x => x.category))];
  const cat = $('category').value;
  const q = $('search').value.toLocaleLowerCase('pt-BR');

  $('itemCount').textContent = `${data.length} itens cadastrados`;

  const total = data.reduce((s, x) => s + Number(x.quantity), 0);
  const cap = data.reduce((s, x) => s + Number(x.capacity), 0);

  $('stats').innerHTML = [
    ['ITENS CADASTRADOS', data.length],
    ['UNIDADES EM ESTOQUE', fmt(total)],
    ['CAPACIDADE TOTAL', fmt(cap)],
    ['OCUPAÇÃO GERAL', cap ? Math.round(total / cap * 100) + '%' : '0%']
  ].map(([a, b]) =>
    `<div class="stat"><span>${a}</span><strong>${b}</strong></div>`
  ).join('');

  const sel = $('category');
  const old = sel.value;

  sel.innerHTML = '<option value="">Todas as categorias</option>' +
    categories.map(c => `<option>${esc(c)}</option>`).join('');

  sel.value = old;

  const shown = data.filter(x =>
    (!cat || x.category === cat) &&
    x.name.toLocaleLowerCase('pt-BR').includes(q)
  );

  $('inventory').innerHTML = shown.map(x => {
    let p = Math.min(100, Math.max(0, x.quantity / x.capacity * 100));

    return `
      <article class="item">
        <div class="item-top">
          <div>
            <div class="item-name">${esc(x.name)}</div>
            <div class="item-cat">${esc(x.category)}</div>
          </div>
          <div class="amount">
            ${fmt(x.quantity)}
            <small style="color:#8d988b">/${fmt(x.capacity)}</small>
          </div>
        </div>
        <div class="bar"><i style="width:${p}%"></i></div>
        <div class="ratio">
          <span>Estoque atual</span>
          <span>${p.toFixed(0)}%</span>
        </div>
      </article>
    `;
  }).join('') || '<p>Nenhum item encontrado.</p>';
}

async function loadData() {
  if (!supabase) {
    $('connection').textContent = 'Modo demonstração • sem sincronização';
    render();
    return;
  }

  const {data: rows, error} = await supabase
    .from('inventory')
    .select('*')
    .order('id');

  if (error) {
    $('connection').textContent = 'Falha ao conectar';
    message(error.message);
    return;
  }

  if (rows?.length) data = rows;

  $('connection').textContent = 'Conectado • dados compartilhados';
  render();
}

// NOVA FUNÇÃO: CARREGAR ITENS NECESSÁRIOS NA PÁGINA PÚBLICA
async function loadNeededItems() {
  const container = $('neededPublic');

  if (!container) return;

  if (!supabase) {
    container.innerHTML = '<p>Não foi possível conectar ao servidor.</p>';
    return;
  }

  const {data: items, error} = await supabase
    .from('needed_items')
    .select('*')
    .order('created_at', {ascending: false});

  if (error) {
    container.innerHTML = '<p>Não foi possível carregar os itens necessários.</p>';
    console.error('Erro ao carregar itens necessários:', error.message);
    return;
  }

  if (!items || items.length === 0) {
    container.innerHTML = '<p>Nenhum item necessário cadastrado no momento.</p>';
    return;
  }

  container.innerHTML = items.map(item => {
    const needed = Number(item.quantity_needed);
    const collected = Number(item.quantity_collected);
    const percent = needed > 0
      ? Math.min(100, Math.round(collected / needed * 100))
      : 0;

    const remaining = Math.max(0, needed - collected);

    return `
      <article class="item">
        <div class="item-top">
          <div>
            <div class="item-name">${esc(item.name)}</div>
            <div class="item-cat">${esc(item.notes || 'Recurso necessário')}</div>
          </div>

          <div class="amount">
            ${fmt(collected)}
            <small style="color:#8d988b">/${fmt(needed)}</small>
          </div>
        </div>

        <div class="bar">
          <i style="width:${percent}%"></i>
        </div>

        <div class="ratio">
          <span>${remaining === 0 ? 'Meta alcançada!' : `Faltam ${fmt(remaining)}`}</span>
          <span>${percent}%</span>
        </div>
      </article>
    `;
  }).join('');
}

async function refreshSession() {
  if (!supabase) return;

  const {data: {session}} = await supabase.auth.getSession();
  currentUser = session?.user || null;

  if (currentUser) {
    const {data: p} = await supabase
      .from('profiles')
      .select('role')
      .eq('id', currentUser.id)
      .maybeSingle();

    role = p?.role || 'member';

    $('authForms').hidden = true;
    $('adminPanel').hidden = false;
    $('userEmail').textContent = currentUser.email;

    $('roleLabel').textContent =
      role === 'admin' ? 'Administrador do clã' :
      role === 'manager' ? 'Responsável autorizado' :
      'Acesso de membro • somente leitura';

    $('adminTools').hidden = !['admin', 'manager'].includes(role);

    if (!$('adminTools').hidden) renderEdit();
  } else {
    $('authForms').hidden = false;
    $('adminPanel').hidden = true;
  }
}

function renderEdit() {
  $('editList').innerHTML = data.map(x => `
    <div class="edit-row">
      <span>${esc(x.name)}</span>
      <input type="number" min="0" max="${x.capacity}"
        value="${x.quantity}" data-id="${x.id}" />
      <button class="button ghost" data-save="${x.id}">Salvar</button>
    </div>
  `).join('');

  $('editList').querySelectorAll('[data-save]').forEach(b => {
    b.onclick = async () => {
      let id = Number(b.dataset.save);
      let inp = $('editList').querySelector(`[data-id="${id}"]`);
      let qty = Number(inp.value);
      let item = data.find(x => Number(x.id) === id);

      if (!Number.isInteger(qty) || qty < 0 || qty > item.capacity) {
        message(`Informe um valor entre 0 e ${item.capacity}.`);
        return;
      }

      const {error} = await supabase
        .from('inventory')
        .update({quantity: qty})
        .eq('id', id);

      if (error) {
        message(error.message);
        return;
      }

      item.quantity = qty;
      render();
      renderEdit();
      message('Quantidade atualizada.');
    };
  });
}

$('search').addEventListener('input', render);
$('category').addEventListener('change', render);

$('loginOpen').onclick = () => {
  $('authDialog').showModal();
  message('');
};

$('signIn').onclick = async () => {
  if (!supabase) {
    message('Configure o Supabase seguindo o GUIA.md.');
    return;
  }

  const {error} = await supabase.auth.signInWithPassword({
    email: $('email').value,
    password: $('password').value
  });

  message(error?.message || '');
  if (!error) await refreshSession();
};

$('signUp').onclick = async () => {
  if (!supabase) {
    message('Configure o Supabase seguindo o GUIA.md.');
    return;
  }

  const {error} = await supabase.auth.signUp({
    email: $('email').value,
    password: $('password').value
  });

  message(error?.message || 'Conta criada. Verifique seu e-mail se a confirmação estiver ativa.');
};

$('reset').onclick = async () => {
  if (!supabase) {
    message('Configure o Supabase seguindo o GUIA.md.');
    return;
  }

  const {error} = await supabase.auth.resetPasswordForEmail($('email').value);

  message(error?.message || 'Se o e-mail estiver cadastrado, você receberá instruções de recuperação.');
};

$('signOut').onclick = async () => {
  await supabase.auth.signOut();
  await refreshSession();
};

$('grantRole').onclick = async () => {
  let email = $('grantEmail').value.trim();

  if (!email) {
    message('Informe o e-mail cadastrado.');
    return;
  }

  const {data: uid, error} = await supabase.rpc(
    'grant_manager_by_email',
    {target_email: email}
  );

  message(error?.message || (uid ? 'Responsável autorizado.' : 'Conta não encontrada.'));
};

// INICIALIZAÇÃO
if (supabase) {
  supabase.auth.onAuthStateChange(() => setTimeout(refreshSession, 0));

  loadData();
  loadNeededItems();
  refreshSession();

  setInterval(() => {
    loadData();
    loadNeededItems();
  }, 30000);
} else {
  render();
}

```

**Agora é só salvar e fazer o commit no GitHub.** Depois me diga “salvei” para verificarmos se os itens necessários aparecem no site.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Use a mesma URL e a mesma chave pública configuradas no admin.js.
// Nunca coloque a chave service_role neste arquivo.
const SUPABASE_URL = 'https://yomzkrmisaeiglszdxgr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_NuCUO8-KRxkHxVM_wIenLg_d3wg89cO';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);
const fmt = n => Number(n || 0).toLocaleString('pt-BR');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let items = [], currentUser = null, role = 'member', canEditInventory = false;

function message(text) { $('message').textContent = text || ''; }
function authMessage(text) { $('authMessage').textContent = text || ''; }

function renderInventory() {
  const categories = [...new Set(items.map(x => x.category))];
  const old = $('category').value;
  $('category').innerHTML = '<option value="">Todas as categorias</option>' +
    categories.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  $('category').value = old;
  const q = $('search').value.trim().toLocaleLowerCase('pt-BR');
  const cat = $('category').value;
  const shown = items.filter(x => (!cat || x.category === cat) && x.name.toLocaleLowerCase('pt-BR').includes(q));
  const total = items.reduce((s,x) => s + Number(x.quantity), 0);
  const capacity = items.reduce((s,x) => s + Number(x.capacity), 0);
  $('itemCount').textContent = `${items.length} itens cadastrados`;
  $('stats').innerHTML = [
    ['ITENS CADASTRADOS', items.length],
    ['UNIDADES EM ESTOQUE', fmt(total)],
    ['CAPACIDADE TOTAL', fmt(capacity)],
    ['OCUPAÇÃO GERAL', capacity ? `${Math.round(total/capacity*100)}%` : '0%']
  ].map(([a,b]) => `<div class="stat"><span>${a}</span><strong>${b}</strong></div>`).join('');
  $('inventory').innerHTML = shown.map(x => {
    const pct = Math.min(100, Math.max(0, Number(x.capacity) ? Number(x.quantity)/Number(x.capacity)*100 : 0));
    return `<article class="item"><div class="item-top"><div><div class="item-name">${esc(x.name)}</div><div class="item-cat">${esc(x.category)}</div></div><div class="amount">${fmt(x.quantity)}<small style="color:#8d988b">/${fmt(x.capacity)}</small></div></div><div class="bar"><i style="width:${pct}%"></i></div><div class="ratio"><span>Estoque atual</span><span>${pct.toFixed(0)}%</span></div></article>`;
  }).join('') || '<p>Nenhum item encontrado.</p>';
}

async function loadInventory() {
  const { data, error } = await supabase.from('inventory').select('*').order('id');
  if (error) { $('connection').textContent = 'Falha ao conectar'; message(error.message); return; }
  items = data || [];
  $('connection').textContent = 'Conectado • dados compartilhados';
  renderInventory();
  if (canEditInventory) renderEdit();
}

async function loadNeededItems() {
  const target = $('neededPublic');
  const { data, error } = await supabase.from('needed_items').select('*').order('created_at', {ascending:false});
  if (error) { target.innerHTML = '<p>Não foi possível carregar os itens necessários.</p>'; console.error(error); return; }
  if (!data?.length) { target.innerHTML = '<p>Nenhum item necessário cadastrado no momento.</p>'; return; }
  target.innerHTML = data.map(x => {
    const needed = Number(x.quantity_needed), collected = Number(x.quantity_collected);
    const pct = needed > 0 ? Math.min(100, Math.round(collected/needed*100)) : 0;
    const remaining = Math.max(0, needed-collected);
    return `<article class="item"><div class="item-top"><div><div class="item-name">${esc(x.name)}</div><div class="item-cat">${esc(x.notes || 'Recurso necessário')}</div></div><div class="amount">${fmt(collected)}<small style="color:#8d988b">/${fmt(needed)}</small></div></div><div class="bar"><i style="width:${pct}%"></i></div><div class="ratio"><span>${remaining ? `Faltam ${fmt(remaining)}` : 'Meta alcançada!'}</span><span>${pct}%</span></div></article>`;
  }).join('');
}

function renderEdit() {
  $('editList').innerHTML = items.map(x => `<div class="edit-row"><span>${esc(x.name)}</span><input type="number" min="0" max="${x.capacity}" value="${x.quantity}" data-qty="${x.id}" aria-label="Quantidade de ${esc(x.name)}"><button class="button ghost" data-save="${x.id}">Salvar</button></div>`).join('');
  $('editList').querySelectorAll('[data-save]').forEach(btn => btn.onclick = async () => {
    const id = Number(btn.dataset.save), item = items.find(x => Number(x.id) === id);
    const input = $('editList').querySelector(`[data-qty="${id}"]`);
    const quantity = Number(input.value);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > Number(item.capacity)) { message(`Informe um valor entre 0 e ${item.capacity}.`); return; }
    const { error } = await supabase.from('inventory').update({quantity}).eq('id', id);
    if (error) { message(error.message); return; }
    message('Quantidade atualizada.');
    await loadInventory();
  });
}

async function refreshSession() {
  const { data: { session } } = await supabase.auth.getSession();
  currentUser = session?.user || null;
  if (!currentUser) {
    $('adminPanel').hidden = true;
    $('loginOpen').textContent = 'Entrar';
    return;
  }
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', currentUser.id).maybeSingle();
  role = profile?.role || 'member';
  const { data: perms } = await supabase.from('profile_permissions').select('can_edit_inventory').eq('user_id', currentUser.id).maybeSingle();
  canEditInventory = role === 'admin' || !!perms?.can_edit_inventory;
  $('adminPanel').hidden = false;
  $('userEmail').textContent = currentUser.email;
  $('roleLabel').textContent = role === 'admin' ? 'Administrador do clã' : canEditInventory ? 'Acesso de edição do inventário' : 'Acesso de membro • somente leitura';
  $('adminTools').hidden = role !== 'admin' && !canEditInventory;
  $('loginOpen').textContent = 'Minha conta';
  if (canEditInventory) renderEdit();
}

$('search').addEventListener('input', renderInventory);
$('category').addEventListener('change', renderInventory);
$('loginOpen').onclick = () => { if (currentUser) $('adminPanel').scrollIntoView({behavior:'smooth'}); else $('authDialog').showModal(); };
$('closeDialog').onclick = () => $('authDialog').close();
$('signIn').onclick = async () => {
  const { error } = await supabase.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});
  authMessage(error?.message || '');
  if (!error) { $('authDialog').close(); await refreshSession(); }
};
$('signUp').onclick = async () => {
  const { error } = await supabase.auth.signUp({email:$('email').value.trim(),password:$('password').value});
  authMessage(error?.message || 'Conta criada. Confira seu e-mail para confirmar o cadastro, se solicitado.');
};
$('reset').onclick = async () => {
  const email = $('email').value.trim();
  if (!email) { authMessage('Informe seu e-mail primeiro.'); return; }
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  authMessage(error?.message || 'Se o e-mail estiver cadastrado, você receberá as instruções de recuperação.');
};
$('signOut').onclick = async () => { await supabase.auth.signOut(); await refreshSession(); message('Você saiu da sua conta.'); };
$('grantRole').onclick = async () => {
  const email = $('grantEmail').value.trim();
  if (!email) { message('Informe o e-mail cadastrado.'); return; }
  const { data, error } = await supabase.rpc('grant_manager_by_email', {target_email:email});
  message(error?.message || (data ? 'Responsável autorizado.' : 'Conta não encontrada.'));
};
supabase.auth.onAuthStateChange(() => setTimeout(refreshSession, 0));

await Promise.all([loadInventory(), loadNeededItems(), refreshSession()]);
setInterval(() => { loadInventory(); loadNeededItems(); }, 30000);

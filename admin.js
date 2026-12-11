
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const URL = 'https://yomzkrmisaeiglszdxgr.supabase.co';
const KEY = 'sb_publishable_NuCUO8-KRxhVM_wIenLg_d3wg89cO';

const db = createClient(URL, KEY);
const $ = id => document.getElementById(id);

let user = null;
let role = 'member';
let perms = {};
let canMembers = false;
let canGoals = false;
let canNeeded = false;
let isAdmin = false;

const say = t => {
  $('feedback').textContent = t;
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

async function init() {
  const { data: { session } } = await db.auth.getSession();
  user = session?.user;

  if (!user) {
    $('status').textContent = 'Faça login primeiro na página principal.';
    say('Entre pela Área responsável no inventário e depois abra o painel.');
    return;
  }

  const { data: profile, error } = await db
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !profile) {
    $('status').textContent = 'Não foi possível validar seu cargo.';
    say(error?.message || 'Perfil não encontrado.');
    return;
  }

  role = profile.role;
  isAdmin = role === 'admin';

  const { data: permissions } = await db
    .from('profile_permissions')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  perms = permissions || {};

  canMembers = isAdmin || !!perms.can_manage_members;
  canGoals = isAdmin || !!perms.can_manage_goals;
  canNeeded = isAdmin || role === 'manager';

  $('status').textContent =
    `Conectado como ${user.email} • ${
      isAdmin ? 'Administrador' :
      role === 'manager' ? 'Responsável' : 'Membro'
    }`;

  if (!isAdmin && !canMembers && !canGoals && !canNeeded) {
    say('Seu cargo não possui permissões para este painel.');
    return;
  }

  document.querySelector('[data-tab="roles"]').hidden = !isAdmin;
  document.querySelector('[data-tab="members"]').hidden = !canMembers;
  document.querySelector('[data-tab="goals"]').hidden = !canGoals;
  document.querySelector('[data-tab="history"]').hidden = !isAdmin && !canMembers;
  document.querySelector('[data-tab="needed"]').hidden = !canNeeded;

  $('members').hidden = !canMembers;
  $('goals').hidden = !canGoals;
  $('needed').hidden = !canNeeded;

  const firstTab = isAdmin ? 'members' :
    canMembers ? 'members' :
    canGoals ? 'goals' : 'needed';

  showTab(firstTab);
  await refresh();
}

function showTab(tab) {
  document.querySelectorAll('.admin-section').forEach(section => {
    section.hidden = section.id !== tab;
  });

  document.querySelectorAll('[data-tab]').forEach(button => {
    button.classList.toggle('active', button.dataset.tab === tab);
  });
}

document.querySelectorAll('[data-tab]').forEach(button => {
  button.addEventListener('click', () => {
    if (button.hidden) return;
    showTab(button.dataset.tab);
  });
});

async function log(action, details) {
  const { error } = await db.from('clan_activity').insert({
    actor_id: user.id,
    action,
    details
  });

  if (error) console.error('Erro ao registrar atividade:', error.message);
}

async function refresh() {
  let members = [];
  let goals = [];
  let history = [];
  let needed = [];

  if (canMembers) {
    const { data, error } = await db
      .from('clan_members')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      say(error.message);
      return;
    }

    members = data || [];
  }

  if (canGoals) {
    const { data, error } = await db
      .from('clan_goals')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      say(error.message);
      return;
    }

    goals = data || [];
  }

  if (canNeeded) {
    const { data, error } = await db
      .from('needed_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      say(error.message);
      return;
    }

    needed = data || [];
  }

  if (isAdmin || canMembers) {
    const { data, error } = await db
      .from('clan_activity')
      .select('*,profiles(email)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      say(error.message);
      return;
    }

    history = data || [];
  }

  $('summary').innerHTML = [
    ['MEMBROS', canMembers ? members.length : '—'],
    ['ATIVOS', canMembers ? members.filter(x => x.status === 'active').length : '—'],
    ['METAS', canGoals ? goals.length : '—'],
    ['CONCLUÍDAS', canGoals ? goals.filter(x => x.status === 'done').length : '—']
  ].map(([label, value]) =>
    `<div class="stat"><span>${label}</span><strong>${value}</strong></div>`
  ).join('');

  if (canMembers) {
    $('memberList').innerHTML = members.map(member => `
      <div class="edit-row">
        <span>
          ${esc(member.name)}
          <small>${esc(member.nickname || '')}</small><br>
          <small>${esc(member.status)}</small>
        </span>
        <button class="button ghost"
          data-member="${member.id}"
          data-state="${member.status}">
          ${member.status === 'active' ? 'Saída' : 'Retorno'}
        </button>
      </div>
    `).join('') || 'Nenhum membro cadastrado.';

    document.querySelectorAll('[data-member]').forEach(button => {
      button.onclick = async () => {
        const state = button.dataset.state === 'active' ? 'left' : 'active';

        const { error } = await db
          .from('clan_members')
          .update({ status: state })
          .eq('id', button.dataset.member);

        if (error) {
          say(error.message);
          return;
        }

        await log(
          state === 'left' ? 'Saída de membro' : 'Retorno de membro',
          `Membro ${button.dataset.member}`
        );

        await refresh();
      };
    });
  }

  if (canGoals) {
    $('goalList').innerHTML = goals.map(goal => `
      <div class="edit-row">
        <span>
          ${esc(goal.title)}<br>
          <small>
            ${esc(goal.goal_type)} • ${esc(goal.status)}
            • prazo ${esc(goal.due_date || '—')}
          </small>
        </span>
        <button class="button ghost" data-goal="${goal.id}">
          Concluir
        </button>
      </div>
    `).join('') || 'Nenhuma meta cadastrada.';

    document.querySelectorAll('[data-goal]').forEach(button => {
      button.onclick = async () => {
        const { error } = await db
          .from('clan_goals')
          .update({ status: 'done' })
          .eq('id', button.dataset.goal);

        if (error) {
          say(error.message);
          return;
        }

        await log('Meta concluída', `Meta ${button.dataset.goal}`);
        await refresh();
      };
    });
  }

  if (canNeeded) {
    $('neededList').innerHTML = needed.map(item => `
      <div class="edit-row">
        <span>
          <strong>${esc(item.name)}</strong><br>
          <small>
            Necessário: ${item.quantity_needed}
            • Arrecadado: ${item.quantity_collected}
          </small><br>
          <small>${esc(item.notes || '')}</small>
        </span>
        <div>
          <input
            type="number"
            min="0"
            max="${item.quantity_needed}"
            value="${item.quantity_collected}"
            id="collected-${item.id}"
            aria-label="Quantidade arrecadada"
          >
          <button class="button ghost" data-save-needed="${item.id}">
            Salvar
          </button>
        </div>
      </div>
    `).join('') || 'Nenhum item necessário cadastrado.';

    document.querySelectorAll('[data-save-needed]').forEach(button => {
      button.onclick = async () => {
        const id = button.dataset.saveNeeded;
        const item = needed.find(x => String(x.id) === String(id));
        const quantity = Number($(`collected-${id}`).value);

        if (!Number.isInteger(quantity) || quantity < 0 || quantity > item.quantity_needed) {
          say('Informe uma quantidade válida, entre zero e o total necessário.');
          return;
        }

        const { error } = await db
          .from('needed_items')
          .update({ quantity_collected: quantity })
          .eq('id', id);

        if (error) {
          say(error.message);
          return;
        }

        await log('Quantidade arrecadada atualizada', `${item.name}: ${quantity}`);
        say('Quantidade atualizada.');
        await refresh();
      };
    });
  }

  if (isAdmin || canMembers) {
    $('historyList').innerHTML = history.map(item => `
      <div class="edit-row">
        <span>
          ${esc(item.action)}<br>
          <small>
            ${esc(item.details)}
            • ${new Date(item.created_at).toLocaleString('pt-BR')}
          </small>
        </span>
      </div>
    `).join('') || 'Sem registros.';
  }
}

$('addMember').onclick = async () => {
  if (!canMembers) return;

  const name = $('memberName').value.trim();

  if (!name) {
    say('Informe o nome do membro.');
    return;
  }

  const { error } = await db.from('clan_members').insert({
    name,
    nickname: $('memberNick').value.trim(),
    notes: $('memberNotes').value.trim(),
    created_by: user.id
  });

  if (error) {
    say(error.message);
    return;
  }

  await log('Membro cadastrado', name);

  $('memberName').value = '';
  $('memberNick').value = '';
  $('memberNotes').value = '';

  say('Membro cadastrado.');
  await refresh();
};

$('addGoal').onclick = async () => {
  if (!canGoals) return;

  const title = $('goalTitle').value.trim();

  if (!title) {
    say('Informe a descrição da meta.');
    return;
  }

  const { error } = await db.from('clan_goals').insert({
    title,
    goal_type: $('goalType').value,
    member_name: $('goalMember').value.trim() || null,
    due_date: $('goalDate').value || null,
    target: Number($('goalTarget').value) || 1,
    created_by: user.id
  });

  if (error) {
    say(error.message);
    return;
  }

  await log('Meta criada', title);
  say('Meta criada.');
  await refresh();
};

$('addNeeded').onclick = async () => {
  if (!canNeeded) return;

  const name = $('neededName').value.trim();
  const quantity = Number($('neededQuantity').value);
  const notes = $('neededNotes').value.trim();

  if (!name) {
    say('Informe o nome do item.');
    return;
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    say('Informe uma quantidade necessária válida.');
    return;
  }

  const { error } = await db.from('needed_items').insert({
    name,
    quantity_needed: quantity,
    quantity_collected: 0,
    notes: notes || null,
    created_by: user.id
  });

  if (error) {
    say(error.message);
    return;
  }

  await log('Item necessário cadastrado', `${name}: ${quantity}`);

  $('neededName').value = '';
  $('neededQuantity').value = '1';
  $('neededNotes').value = '';

  say('Item necessário cadastrado.');
  await refresh();
};

$('saveRole').onclick = async () => {
  if (!isAdmin) return;

  const email = $('roleEmail').value.trim().toLowerCase();
  const newRole = $('roleName').value;

  if (!email) {
    say('Informe o e-mail da conta.');
    return;
  }

  const { data: target, error } = await db
    .from('profiles')
    .select('id,email,role')
    .ilike('email', email)
    .maybeSingle();

  if (error || !target) {
    say(error?.message || 'Conta não encontrada.');
    return;
  }

  if (target.id === user.id) {
    say('O cargo da administradora principal não pode ser alterado aqui.');
    return;
  }

  const { error: roleError } = await db.rpc('set_clan_role', {
    target_email: email,
    new_role: newRole,
    inventory_access: $('pInventory').checked,
    members_access: $('pMembers').checked,
    goals_access: $('pGoals').checked
  });

  if (roleError) {
    say(roleError.message);
    return;
  }

  await log('Cargo/permissões alterados', `${email}: ${newRole}`);
  say('Cargo e permissões salvos.');
};

init();

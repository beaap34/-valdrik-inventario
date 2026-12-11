import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const URL='https://yomzkrmisaeiglszdxgr.supabase.co';
const KEY='sb_publishable_NuCUO8-KRxkHxVM_wIenLg_d3wg89cO';
const db=createClient(URL,KEY), $=id=>document.getElementById(id);
let user=null, role='member', perms={};
const say=t=>$('feedback').textContent=t;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function init(){
 const {data:{session}}=await db.auth.getSession(); user=session?.user;
 if(!user){$('status').textContent='Faça login primeiro na página principal.';say('Entre pela Área responsável no inventário e depois abra o painel.');return;}
 const {data:p,error}=await db.from('profiles').select('role').eq('id',user.id).maybeSingle();
 if(error||!p){$('status').textContent='Não foi possível validar seu cargo.';say(error?.message||'Perfil não encontrado.');return;}
 role=p.role;
 const {data:pr}=await db.from('profile_permissions').select('*').eq('user_id',user.id).maybeSingle();
 perms=pr||{};
 const isAdmin=role==='admin', canMembers=isAdmin||!!perms.can_manage_members, canGoals=isAdmin||!!perms.can_manage_goals, canRoles=isAdmin;
 $('status').textContent=`Conectado como ${user.email} • ${isAdmin?'Administrador':role==='manager'?'Responsável':'Membro'}`;
 if(!isAdmin&&!canMembers&&!canGoals){say('Seu cargo não possui permissões para este painel.');return;}
 document.querySelector('[data-tab="roles"]').hidden=!canRoles;
 document.querySelector('[data-tab="members"]').hidden=!canMembers;
 document.querySelector('[data-tab="goals"]').hidden=!canGoals;
 document.querySelector('[data-tab="history"]').hidden=!isAdmin&&!canMembers;
 if(!canMembers)$('members').hidden=true;
 if(!canGoals)$('goals').hidden=true;
 await refresh();
}
async function log(action,details){await db.from('clan_activity').insert({actor_id:user.id,action,details});}
async function refresh(){
 const [m,g,h]=await Promise.all([
  db.from('clan_members').select('*').order('created_at',{ascending:false}),
  db.from('clan_goals').select('*').order('created_at',{ascending:false}),
  db.from('clan_activity').select('*,profiles(email)').order('created_at',{ascending:false}).limit(100)
 ]);
 if(m.error||g.error||h.error){say((m.error||g.error||h.error).message);return;}
 $('summary').innerHTML=[['MEMBROS',m.data.length],['ATIVOS',m.data.filter(x=>x.status==='active').length],['METAS',g.data.length],['CONCLUÍDAS',g.data.filter(x=>x.status==='done').length]].map(([a,b])=>`<div class="stat"><span>${a}</span><strong>${b}</strong></div>`).join('');
 $('memberList').innerHTML=m.data.map(x=>`<div class="edit-row"><span>${esc(x.name)} <small>${esc(x.nickname||'')}</small><br><small>${esc(x.status)}</small></span><button class="button ghost" data-member="${x.id}" data-state="${x.status}">${x.status==='active'?'Saída':'Retorno'}</button></div>`).join('')||'Nenhum membro cadastrado.';
 $('goalList').innerHTML=g.data.map(x=>`<div class="edit-row"><span>${esc(x.title)}<br><small>${esc(x.goal_type)} • ${esc(x.status)} • prazo ${esc(x.due_date||'—')}</small></span><button class="button ghost" data-goal="${x.id}">Concluir</button></div>`).join('')||'Nenhuma meta cadastrada.';
 $('historyList').innerHTML=h.data.map(x=>`<div class="edit-row"><span>${esc(x.action)}<br><small>${esc(x.details)} • ${new Date(x.created_at).toLocaleString('pt-BR')}</small></span></div>`).join('')||'Sem registros.';
 document.querySelectorAll('[data-member]').forEach(b=>b.onclick=async()=>{const state=b.dataset.state==='active'?'left':'active';const {error}=await db.from('clan_members').update({status:state}).eq('id',b.dataset.member);if(error){say(error.message);return;}await log(state==='left'?'Saída de membro':'Retorno de membro',`Membro ${b.dataset.member}`);await refresh();});
 document.querySelectorAll('[data-goal]').forEach(b=>b.onclick=async()=>{const {error}=await db.from('clan_goals').update({status:'done'}).eq('id',b.dataset.goal);if(error){say(error.message);return;}await log('Meta concluída',`Meta ${b.dataset.goal}`);await refresh();});
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('.admin-section').forEach(s=>s.hidden=s.id!==b.dataset.tab);document.querySelectorAll('[data-tab]').forEach(x=>x.className='button ghost');b.className='button primary';});
$('addMember').onclick=async()=>{if(!perms.can_manage_members&&role!=='admin')return;const name=$('memberName').value.trim();if(!name){say('Informe o nome do membro.');return;}const {error}=await db.from('clan_members').insert({name,nickname:$('memberNick').value.trim(),notes:$('memberNotes').value.trim(),created_by:user.id});if(error){say(error.message);return;}await log('Membro cadastrado',name);$('memberName').value='';$('memberNick').value='';$('memberNotes').value='';say('Membro cadastrado.');await refresh();};
$('addGoal').onclick=async()=>{if(!perms.can_manage_goals&&role!=='admin')return;const title=$('goalTitle').value.trim();if(!title){say('Informe a descrição da meta.');return;}const {error}=await db.from('clan_goals').insert({title,goal_type:$('goalType').value,member_name:$('goalMember').value.trim()||null,due_date:$('goalDate').value||null,target:Number($('goalTarget').value)||1,created_by:user.id});if(error){say(error.message);return;}await log('Meta criada',title);say('Meta criada.');await refresh();};
$('saveRole').onclick=async()=>{if(role!=='admin')return;const email=$('roleEmail').value.trim().toLowerCase(),newRole=$('roleName').value;if(!email){say('Informe o e-mail da conta.');return;}const {data:target,error}=await db.from('profiles').select('id,email,role').ilike('email',email).maybeSingle();if(error||!target){say(error?.message||'Conta não encontrada.');return;}if(target.id===user.id){say('O cargo da administradora principal não pode ser alterado aqui.');return;}const {error:re}=await db.rpc('set_clan_role',{target_email:email,new_role:newRole,inventory_access:$('pInventory').checked,members_access:$('pMembers').checked,goals_access:$('pGoals').checked});if(re){say(re.message);return;}await log('Cargo/permissões alterados',`${email}: ${newRole}`);say('Cargo e permissões salvos.');};
init();

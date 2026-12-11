# VALDRIK — Inventário do Clã

Aplicação web responsiva com visual nórdico, catálogo público, login de responsáveis e controle de estoque compartilhado.

## O que já está no projeto
- Os 39 itens originais, com as quantidades e capacidades informadas.
- Busca e filtro por categoria.
- Resumo do estoque.
- Área de login, recuperação de senha e edição de quantidades.
- Permissões no banco: visitante lê; responsável/admin atualiza; somente admin promove responsáveis.
- Atualização automática da tela a cada 30 segundos.

## Importante: demonstração x sistema online
Ao abrir `index.html` sem configurar Supabase, o catálogo funciona em modo demonstração no navegador. As alterações compartilhadas, login e permissões só funcionam depois de conectar um projeto Supabase.

## Configuração gratuita

1. Crie uma conta gratuita em https://supabase.com e um projeto.
2. No painel do Supabase, abra **SQL Editor**, cole todo o conteúdo de `supabase.sql` e execute.
3. Em **Project Settings → API**, copie a **Project URL** e a chave pública **anon/publishable**.
4. Abra `app.js` e preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY`. Nunca use a `service_role` key no navegador.
5. Publique a pasta em um host estático gratuito, por exemplo Cloudflare Pages (Direct Upload) ou GitHub Pages.
6. Abra o endereço publicado, clique em **Área responsável** e crie sua conta.
7. Confirme o e-mail, se a confirmação estiver habilitada. Depois volte ao SQL Editor e execute, trocando o endereço pelo seu:
   ```sql
   update public.profiles
   set role='admin'
   where lower(email)=lower('seu-email@exemplo.com');
   ```
8. Entre novamente no site. Você será o primeiro administrador. Para autorizar alguém, a pessoa precisa criar a própria conta primeiro; depois informe o e-mail dela na seção **Autorizar responsável**.

## E-mail e recuperação de senha
A função de recuperação chama o fluxo padrão do Supabase Auth. O envio de e-mails no plano gratuito tem limites e pode exigir configurar SMTP próprio para uso confiável. O site não consegue mostrar um código recebido sem que o serviço de e-mail o envie. Configure também as URLs de redirecionamento em **Authentication → URL Configuration** para o domínio publicado.

## Segurança
- Não publique nem compartilhe a chave `service_role`.
- Não permita que usuários alterem cargos manualmente no navegador.
- O primeiro admin é promovido no SQL Editor, por você, depois de criar sua conta. Isso evita que um visitante aleatório se torne administrador antes de você.
- Mantenha o projeto e a conta Supabase protegidos com senha forte e autenticação em duas etapas.

## Limites do gratuito
Supabase e Cloudflare Pages oferecem planos gratuitos sujeitos a limites, políticas e mudanças. O uso básico de um inventário pequeno normalmente cabe nos limites, mas disponibilidade, envio de e-mail e domínio próprio podem exigir configuração adicional ou custo. Nenhum serviço externo pode ser garantido como gratuito para sempre.

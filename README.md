SC MONITOR - VERSÃO 5.2.2
========================================================================

       Painel Local de Audiência, Chat, Gorjetas, Metas e Moderação

                               para Stripchat
========================================================================

O SC Monitor é uma extensão para navegadores Chromium que monitora, em tempo
real, a atividade das salas do Stripchat. Os dados são processados e guardados
localmente no navegador. A versão 5.2.2 refina os indicadores de comportamento
e a verificação de cobertura da presença, além de compactar a lista de dias
presentes. A versão 5.2.1 aprimora os relatórios de dias com incidente,
incluindo observações, tempo e visitas específicos de cada dia e a
identificação de usuários também presentes em dias sem incidente. A versão
5.2.0 adicionou a marcação investigativa e a lista detalhada de presença.
Também amplia os relatórios e recursos de segurança com alertas heurísticos de
comportamento atípico, listas manuais de usuários e registros de moderação
organizados por usuário. Aprimora a
visualização conjunta de ganhos e audiência. Mantém a detecção offline da
versão 5.0.3 e as melhorias analíticas da versão 5.0.

[Português](README.md) | [English](README.en.md) | [Español](README.es.md)

------------------------------------------------------------------------
📌 NOVIDADES DA VERSÃO 5.2.2
------------------------------------------------------------------------

RELATÓRIOS E SEGURANÇA CENTRADOS NO USUÁRIO

   - Vários dias presentes ficam recolhidos em um contador expansível. A
     classificação comportamental combina sinais independentes e exibe suas
     evidências e horários; pontuações antigas são identificadas como legadas.
     Cobertura parcial ou não verificada não confirma ausência, e o horário
     original da publicação fica separado do momento em que o dia foi marcado.

   - Nos relatórios, um dia pode ser marcado como associado a um vazamento de
     vídeo, com campos de site e observações. No relatório por período, é possível
     filtrar os dias marcados pelo site informado. O card destaca o dia e lista os
     usuários presentes com classificação, liga/nível, entrada, saída, tempo e
     visitas referentes àquele dia, tokens, gorjetas e mensagens. No relatório
     por período, o filtro “Dias com incidente” consolida esses usuários e
     indica se também estiveram presentes em dias sem incidente. A marcação
     indica presença registrada; não identifica ou acusa autores do vazamento.

   - Relatórios por período com dois ou mais dias mostram, em largura total,
     ganhos de tokens e média de espectadores por dia. A linha do tempo de
     eventos e moderação usa uma escala comum para comparar as barras.

   - Usuários silenciados e registros de moderação são apresentados em um só
     cartão, agrupados por usuário. Os detalhes podem ser expandidos por pessoa,
     e a origem indica quando o silenciamento foi confirmado automaticamente.

   - A classificação manual permite organizar usuários em Whitelist ou
     Blacklist, tanto na lista de usuários quanto nos relatórios. Essas marcações
     são para organização e revisão; não comprovam comportamento malicioso.

   - Alertas heurísticos destacam comportamento atípico, como presença
     prolongada sem mensagens ou tokens combinada com nomes genéricos ou
     entradas e saídas sincronizadas. São sinais para revisão, não prova de bot
     ou gravação.


------------------------------------------------------------------------
📌 NOVIDADES E FUNCIONALIDADES DA VERSÃO 5.0
------------------------------------------------------------------------

COMPARAÇÃO POR DIA DA SEMANA E TRANSPARÊNCIA DAS MÉTRICAS

   - Relatórios por período comparam média de tokens, média e pico de
     espectadores por dia da semana, contando apenas dias com histórico salvo.

   - A média de audiência informa o número de amostras coletadas durante o
     monitoramento; as categorias de público podem se sobrepor.

   - Valores de shows são estimativas baseadas no estado do player e nas
     tarifas configuradas, não uma confirmação de pagamento.

   - A lista de suspeitos considera a visita atual observada na lista de
     usuários, descontando mensagens e tokens anteriores à visita. Ao encerrar
     o monitoramento da sala offline, as visitas abertas são finalizadas.

   - Menu e roleta são lidos a partir dos eventos e mensagens exibidos no chat.
     O monitoramento não lê parâmetros de iframe.


1. PERSISTÊNCIA ACUMULATIVA DE METAS DA SALA

   - Blindagem contra re-renderizações do DOM e trocas de abas no chat.

   - Acumulador inteligente (Merge) que mantém o histórico de metas da

     live mesmo quando saem da área visível do chat ou entram em modo

     ticket/offline.

   - Preservação de status (Pendente, Completa, Interrompida) e envio

     automático de metas concluídas para a lista de pendências.


2. LISTA DE TAREFAS (PARA FAZER) & CÓPIA RÁPIDA

   - Adição automática de pedidos via Menu de Gorjetas, Resultados de

     Plugins/Roleta, Fã-Clube e Metas concluídas.

   - Exibição completa no painel com horário [HH:MM:SS], usuário e origem.

   - Novo botão "📋 Copiar Pendentes": exporta apenas as tarefas ainda não

     concluídas para a área de transferência em formato limpo e encadeado:

     descrição (@nickusuario) -> descrição (@outrousuario).


3. CONTABILIZAÇÃO DE SHOWS (PRIVADO, EXCLUSIVO, GRUPO E INGRESSO)

   <img width="1451" height="692" alt="show" src="https://github.com/user-attachments/assets/26bc3a31-c71f-4949-a010-92085d69293e" />   
   - Cobrança e registro imediato no início do show, seguidos de ciclos

     precisos a cada 60 segundos ativos.

   - Cálculo dinâmico em Shows em Grupo baseado na tarifa por minuto e na

     quantidade de participantes assistindo.

   - Classificação diferenciada de Ingressos (Ticket Shows) validada por

     DOM, valor anunciado e entrada confirmada do usuário.


4. DETECÇÃO DE ESPECTADORES SUSPEITOS / BOTS

   - Análise comportamental cruzando tempo de permanência sem interação,
     liga/nível (foco em contas Cinza nível <= 9), padrões numéricos ou
     genéricos de nick e saídas/retornos sincronizados em shows restritos.

   - Alertas de comportamento atípico também avaliam usuários fora das contas
     cinzas após presença prolongada sem mensagens ou tokens, considerando
     padrões de nome e entradas/saídas sincronizadas. São heurísticas para
     revisão, não confirmação de bot.

   - Whitelist e blacklist são classificações manuais por usuário, salvas para
     organização e revisão. Elas não comprovam gravação nem comportamento
     malicioso.


5. PAINÉIS ANALÍTICOS (LIVE ATIVA & CONSOLIDADO DIÁRIO)

   - 📊 Painel Analítico (Live Ativa): visão em tempo real com picos e
     médias de espectadores, atividade efetiva, tokens e retenção.
     <img width="598" height="525" alt="Analítico" src="https://github.com/user-attachments/assets/1bb461de-f68f-4918-8da2-fac3b45937ef" />

   - Retenção Hoje apresenta a quantidade de usuários novos e recorrentes,
     além do percentual de retorno. Usuários sem data de primeira visita
     conhecida são classificados como recorrentes, sem presumir que sejam novos.

   - Atividade efetiva é o tempo líquido em transmissão ao vivo dividido pelo
     tempo bruto monitorado; Ritmo estima tokens por hora líquida da live.

   - 📅 Consolidado Diário (Hoje): integra todas as lives do dia, incluindo
     tokens, maior pico de espectadores e estatísticas de usuários e ligas.
     
     <img width="602" height="620" alt="Diário" src="https://github.com/user-attachments/assets/a77bd62f-160d-4736-958f-c276c4ac62e7" />

   - Fluxo de Tokens permite escolher blocos de 5, 10 ou 30 minutos, 1 hora
     ou Automático, que ajusta o intervalo aos dados disponíveis. Diferenças
     entre o total diário e os registros por minuto são recuperadas no bloco
     atual; o tooltip identifica esses tokens sem horário registrado.
     Nos relatórios do dia, tokens sem horário são informados à parte e não
     distribuídos artificialmente pelos intervalos.
     No painel da live, o fluxo médio de pessoas listadas permite escolher
     Auto, 5, 10 ou 30 minutos, ou 1 hora. O modo Auto ajusta o bloco aos dados
     disponíveis, e o gráfico é recalculado a cada 2 minutos.

   - A aba Usuários mostra áreas independentes por liga e a linha do total de
     usuários listados por intervalo. O bloco pode ser definido como Auto, 5,
     10 ou 30 minutos, ou 1 hora. O pico de espectadores da sala continua
     indicado no cabeçalho; espectadores sem nick visível não entram na
     contagem de listados.
     <img width="657" height="561" alt="usuarios" src="https://github.com/user-attachments/assets/c77ac079-2deb-443a-84fa-fd9c5c01fbe5" />

6. EVENTOS E RESUMOS POR LIVE OU DIA

   - A tabela de eventos e os blocos de resumo da aba Eventos podem alternar
     entre os dados da live atual e os dados acumulados no dia.

   - O seletor Live/Dia atualiza em conjunto a lista de eventos, o resumo
     consolidado por item, o gráfico de ganhos por tipo e o ranking de usuários.

   - Filtros Todos, Gorjetas, Menu e Metas/Shows continuam disponíveis. O
     filtro Menu limita a lista a eventos de menu/pedido; Metas/Shows inclui
     objetivos épicos, shows e ingressos.

   - Eventos são separados por data local (horário de Brasília), evitando que
     os registros de um dia anterior apareçam no resumo do dia atual.


7. MODERAÇÃO AUTOMÁTICA & RASTREAMENTO DE SILENCIADOS

   - Cadastro dinâmico de palavras-chave proibidas por modelo em tags.

   - Tentativa automática de silenciamento via modal de confirmação e

     histórico completo (PENDENTE, SUCESSO ou FALHA).

   - Detecção robusta de usuários silenciados no chat (.user-muted-message)

     com registro do autor, moderador e última mensagem capturada.

   - A aba Moderação mostra as mensagens moderadas do dia atual. Nos relatórios,
     usuários silenciados e registros de moderação ficam agrupados por usuário,
     com detalhes expansíveis e indicação de silenciamento automático quando
     confirmado. No relatório por período, é possível remover detalhes do
     período selecionado sem alterar os totais agregados.


8. CONTROLE DE TEMPO & INTERFACE FLUTUANTE

   - Cronômetros independentes para Tempo Bruto e Tempo Líquido ativo.

   - No modo Monitorar Sala, a coleta começa quando o SC Monitor detecta a
     transmissão ao vivo ou o estado “Em espera”. Durante a espera, conta o
     Tempo Bruto, mas não o Tempo Líquido. Ao detectar que a modelo ficou
     offline, o Tempo Bruto pausa imediatamente, embora a coleta continue
     durante a janela de tolerância usada para decidir se a mesma live retornou:
     2 minutos desde a detecção local e também desde a última mensagem real,
     prevalecendo o prazo posterior. O contador não usa o horário relativo do site.
     Cada nova mensagem real reinicia o prazo de inatividade; avisos automáticos
     e alterações em mensagens antigas não. Se o prazo terminar, a live é
     encerrada; se a modelo voltar depois, uma nova live começa.

   - Painel arrastável pelo cabeçalho ou pela barra inferior interna, que
     mostra a data e a logo. O tamanho pode ser ajustado pelos quatro cantos;
     o painel também pode ser fixado e oferece coleta automática alternando
     abas de chat e usuários.

   - O ícone da extensão mostra o avatar da modelo enquanto o monitoramento
     está ativo.


9. EXPORTAÇÃO E HISTÓRICO LOCAL

   - Exportação completa do relatório de usuários, visitas, tempo e tokens
     em formato CSV.

   - A Página de Relatórios é a página dedicada da extensão. Abra-a pelo popup
     ou pelo botão “↗ Página de relatório” na aba Relatório do painel. Nela,
     você consulta os
     relatórios detalhados, filtra modelo e datas, exporta CSV e acessa as
     ferramentas para importar/exportar backups e apagar dados. Os relatórios
     por período também mostram a evolução diária de usuários novos e
     recorrentes quando esses dados foram salvos. O rei atual de cada dia
     também é registrado e exibido no relatório diário e no resumo por período.
     O relatório diário também conta os shows por tipo e estima os ganhos em
     tokens e informa o horário de início e fim de cada show. Para cada Ticket
     show, detalha ingressos vendidos, preço por ingresso e ganho estimado
     quando esses dados foram capturados. Também
     permite abrir a lista de participantes de cada Ticket show ou Show em
     Grupo. No relatório por período, os shows ficam em pastas recolhíveis por
     tipo e, dentro delas, por data; listas de participantes registradas
     continuam disponíveis para consulta. A depender do momento em que a
     extensão é iniciada, alguns anúncios, compras ou gorjetas podem não ser
     capturados, então os valores apresentados podem variar.
     Cada usuário aparece uma vez, com a quantidade de vezes que entrou.
     Nos relatórios de Dia e Live, também é possível registrar manualmente
     ganhos de chat privado, Show Privado e Show Exclusivo, com valor e nick
     opcional. Para shows privados e exclusivos, escolha um show existente ou
     crie um novo; os valores entram nos totais do dia, da live e do período.
     Cada ganho registrado pode ser apagado individualmente; valores ainda não
     enviados são preservados quando o relatório é atualizado.
   - Nos gráficos de Dia e Live, o modo Automático escolhe o intervalo pela
     distância entre a primeira e a última amostra por minuto disponível:
     até 9 min: 1 min; 10–29 min: 2 min; 30–59 min: 5 min; 1h–1h39: 10 min;
     1h40–2h59: 20 min; 3h–4h59: 30 min; a partir de 5h: 1 hora. Também é
     possível selecionar manualmente o intervalo.
   - O período também oferece mapa de calor dia/hora, linha do tempo de atividade e
     moderação, engajamento por usuário, eficiência da audiência, contribuição por liga
     e histórico combinado de metas e shows.
     <img width="557" height="817" alt="Popup" src="https://github.com/user-attachments/assets/21ed5981-6721-426d-b43a-76cc31b0d6b0" />
     <img width="1794" height="892" alt="pagina relatorio" src="https://github.com/user-attachments/assets/b5c41815-a284-4d27-8cf2-1a4a3a04e03c" />
     
   COMO LER OS GRÁFICOS DOS RELATÓRIOS

   <img width="1886" height="877" alt="relatorio" src="https://github.com/user-attachments/assets/8a8802dc-5f08-4ca1-8573-a037c72d3236" />
   - Na Página de Relatórios, há três visões: Dia, Live e Período. Escolha o
     modelo/sala e os dados disponíveis; no relatório por período, defina as datas
     e separe os resultados por dia, semana ou mês. Também é possível comparar
     dois períodos. As seleções dos filtros são mantidas ao recarregar a página.

   - Nos relatórios de Dia e Live, o gráfico combinado mostra tokens por intervalo
     junto da evolução do público e marca os tipos de show registrados. A seção
     Shows resume quantidades e ganhos; nos relatórios diário, de Live e por
     período, também permite consultar os participantes registrados em cada
     Ticket show e Show em Grupo. Os gráficos de fluxo detalham tokens e pessoas
     listadas; escolha o tamanho dos blocos ou use Automático, que ajusta o
     intervalo ao período entre a primeira e a última amostra por minuto
     disponível.
     Tokens sem horário registrado são informados à parte e não são distribuídos
     artificialmente nos blocos.

   - No relatório diário, os gráficos e indicadores de audiência mostram retenção,
     pico/média de usuários e distribuição por liga. A composição de ganhos agrupa
     tokens por categoria. Os gráficos de desempenho comparam duração e tokens
     entre as lives do dia; os rankings mostram maiores gorjetas, opções de menu e
     resultados de roleta registrados. Tabelas complementares apresentam lives,
     doadores, suspeitas e usuários silenciados quando há dados. O resumo diário
     também conta os shows iniciados por tipo: ticket, privado, exclusivo e em grupo.
     O card “Dia marcado com vazamento” pode ser marcado ou desmarcado, registra
     o site e as observações do dia, e mostra
     uma tabela ampla dos usuários presentes: classificação manual, liga/nível,
     horários de cada entrada e saída, tempo em sala, visitas, tokens, gorjetas
     e mensagens. No relatório por período, os horários também mostram a data.
     Históricos anteriores ao registro desses eventos não são reconstruídos.
     Quando marcado, o card fica destacado em vermelho, sem atribuir autoria do vazamento.

   - No relatório por Live, o gráfico combinado mostra público e ganhos da live
     nos intervalos selecionados. Também há fluxo de tokens e usuários listados,
     ganhos por categoria e, quando outra live é selecionada para comparação,
     uma tabela com as principais diferenças.

   - No relatório por Período, “Ganhos por data/semana/mês” soma os tokens em cada
     agrupamento. “Tokens por horário” reúne os registros do mesmo horário em todo
     o período; já “Média de tokens por horário” divide esse total pelos dias
     ativos. Os gráficos de ritmo usam tk/h e consideram o tempo líquido ao vivo.
     “Maior gorjeta” apresenta o maior valor do agrupamento, não a soma das gorjetas.
     O filtro “Dias com incidente” pode limitar o período aos dias associados
     a vazamentos; o seletor “Filtrar por site” restringe os dias marcados ao
     site escolhido. O relatório consolida os usuários presentes nesses dias e
     informa se também estiveram em dias sem incidente.

   - Os gráficos de público incluem pico e média de espectadores por dia, médias
     por horário, além de médias de usuários listados e de usuários com tokens por
     horário, data e dia da semana. Médias horárias de audiência e de usuários
     listados/com tokens são ponderadas pelas amostras registradas; médias por
     data ou dia da semana usam os dias com dados. O pico de usuários com tokens
     por horário é a maior contagem observada naquela hora, não uma média.

   - A área de lives mostra frequência de dias ativos, duração bruta e líquida,
     ganhos totais por live e ritmo por período. O gráfico de duração por live
     permite rolagem horizontal quando há mais de 10 lives; o ranking de ganhos
     por live permite rolagem vertical. Os gráficos de novos/recorrentes
     e doadores mostram a evolução por agrupamento; nas séries de doadores, a
     mesma pessoa pode aparecer em dias diferentes. A comparação entre períodos
     exibe médias de tokens e, quando disponíveis, de espectadores.

   - O mapa de calor organiza tokens por dia da semana e hora; a intensidade da
     cor representa tokens, e o tooltip informa também eventos e público médio.
     A linha do tempo separa eventos de moderação por hora. As tabelas de
     engajamento, ligas, doadores e rei da sala complementam esses gráficos com
     métricas individuais ou totais.

   - Os gráficos de suspeitas e silenciados contam usuários distintos em cada
     intervalo; não representam uma contagem acumulada de pessoas únicas no
     período inteiro. Suspeita de bot é uma indicação heurística, não uma
     confirmação. Gráficos podem aparecer vazios quando não há registros salvos;
     valores ausentes não significam necessariamente zero atividade.

   - Na linha do tempo do período, cada meta e show pode ser apagado individualmente.
     A ação pede confirmação, remove o registro do histórico e não recalcula métricas
     agregadas. É necessário pausar o monitoramento do modelo antes da exclusão.
   - Relatórios diário e por período mostram a conversão de novos e recorrentes em
     doadores quando há dados completos. No período, recorrentes são contados por dia;
     uma mesma pessoa pode aparecer em mais de um dia.

   - Para validar o total do rei, o valor do site é mantido até coincidir com a
     soma das gorjetas capturadas no chat; depois dessa confirmação, o relatório
     acompanha a soma do chat. Se o limite para virar rei aparecer antes do nome,
     o sistema identifica quem alcançou esse limite. Esse histórico começa com
     esta versão e guarda apenas o rei mais recente observado em cada dia.

   - Backup completo ou limitado a uma modelo em JSON, disponível no painel e
     na página de relatórios, com validação, prévia, confirmação e limite de
     25 MiB. A restauração seletiva substitui os dados daquela modelo e preserva
     os demais, inclusive no histórico compartilhado. Backups antigos continuam
     sendo reconhecidos como completos; um backup limitado não pode ser aplicado
     como restauração completa.
     
     <img width="735" height="457" alt="Backup" src="https://github.com/user-attachments/assets/0f5b9ae7-353f-4f92-a45e-d39975a685a1" />     

   - O histórico é armazenado no IndexedDB da extensão, mais adequado para
     volumes maiores que o armazenamento chave/valor do navegador.

   - O uso do IndexedDB exibido na aba Histórico é uma estimativa do tamanho
     serializado dos dados; o espaço real ocupado pelo navegador pode variar.

   - A restauração verifica todas as abas Stripchat abertas; pause o
     monitoramento antes de importar. A restauração completa substitui os dados
     locais do SC Monitor; exporte um backup atual antes de restaurar outro
     arquivo. Guarde o arquivo exportado fora do navegador para evitar perda ao
     desinstalar.

   - Isolamento automático de contexto ao navegar entre salas (SPA).


------------------------------------------------------------------------
📖 GUIA DAS ABAS E DOS CONTROLES DO PAINEL
------------------------------------------------------------------------

ABAS

   - 📊 Geral: mostra a sala e o estado do monitoramento, tokens da live e
     do dia, tempos bruto e líquido, espectadores e configurações de tarifas
     do Fan Club e dos shows. Os valores de shows são estimativas.
     <img width="618" height="190" alt="Geral" src="https://github.com/user-attachments/assets/ad4d40dd-0ad5-455d-a4a8-bb36bb804a32" />
     <img width="600" height="337" alt="Configuração" src="https://github.com/user-attachments/assets/adf8e6f1-1e56-4bab-bb77-0806e6cb54a2" />

   - 👥 Usuários: apresenta os números de audiência, novos e recorrentes,
     ligas, o gráfico de usuários listados e a lista de usuários com tokens,
     gorjetas e mensagens. Os filtros permitem ver todos, novos ou recorrentes.
     Também permite marcar usuários manualmente como Whitelist ou Blacklist e
     exibe alertas heurísticos de comportamento atípico; esses sinais não
     confirmam que uma conta seja bot.
     <img width="632" height="230" alt="usuario" src="https://github.com/user-attachments/assets/9c1a5a94-4412-4c69-8763-266e2f6d15e0" />

   - 💰 Eventos: reúne eventos capturados, como gorjetas, compras de conteúdo,
     menu, metas e shows. Os filtros separam todos, gorjetas, menu e metas/shows.
     Inclui as tarefas/pendências geradas a partir de pedidos e as metas da sala;
     clique em uma tarefa para marcá-la como concluída.
     
     <img width="640" height="267" alt="Eventos" src="https://github.com/user-attachments/assets/4436ddc5-37fa-4f0c-b06d-32d0be339c4d" />

   - 🛡️ Moderação: permite cadastrar palavras e frases proibidas e consulta
     mensagens moderadas do dia atual e usuários silenciados. Os relatórios por
     período preservam o histórico e as mensagens associadas. É possível
     remover um detalhe sem alterar os totais agregados.
     <img width="637" height="320" alt="Moderação" src="https://github.com/user-attachments/assets/d9b90e47-a8c1-40cd-90d4-5213edca53f0" />

   - 🗂️ Histórico: lista salas/modelos e dados diários salvos, com ações sobre
     os registros. Também permite exportar/importar backups completos ou de uma
     modelo. Pause o monitoramento de todas as abas abertas antes de restaurar.
     <img width="633" height="251" alt="Histórico" src="https://github.com/user-attachments/assets/a2a24745-8852-4438-a4b5-bbb39b203633" />

   - 📑 Relatório: compara dados da live, do dia ou de um período. Selecione a
     sala e as datas para consultar gráficos e métricas; o botão
     “↗ Página de relatório” abre a Página de Relatórios com os relatórios
     detalhados. “Copiar Resumo” e “CSV”
     exportam os dados do relatório selecionado.
     
     <img width="640" height="257" alt="pagina de relatorio" src="https://github.com/user-attachments/assets/a47a90f7-c7d0-4974-b3f4-6badae6a0c96" />


CONTROLES DO PAINEL

   - Idioma: escolha Português (Brasil), Español ou English no cabeçalho do
     painel ou na página de relatórios. A preferência é aplicada às interfaces abertas.
     
     <img width="640" height="258" alt="idioma" src="https://github.com/user-attachments/assets/d9a3bc93-32a7-4638-b9c6-852adee1d358" />

   - Monitorar / Pausar Monitor: inicia ou encerra manualmente a coleta da
     live atual. Pausar encerra e salva a live; não apaga o histórico diário.
     <img width="681" height="302" alt="Botão Monitorar" src="https://github.com/user-attachments/assets/d0549c14-3bdd-4ff4-8b36-c87e360c39fe" />

   - Coleta Automática: enquanto o monitoramento está ativo, alterna entre as
     abas de chat e usuários aproximadamente a cada 15 segundos para atualizar
     eventos e a lista de usuários; depois retorna ao chat. Não inicia o
     monitoramento por conta própria.
     <img width="681" height="302" alt="Coleta Automática" src="https://github.com/user-attachments/assets/0d193198-201d-45bd-bf18-6d4a8b3248d7" />

   - Monitorar sala (OFF ⇄ ON): acompanha automaticamente a sala aberta. Inicia
     a coleta quando detecta a transmissão ao vivo ou o estado “Em espera”.
     Enquanto a sala está em espera, conta o Tempo Bruto, mas não o Tempo
     Líquido. Quando a modelo fica offline, o Tempo Bruto pausa assim que o SC
     Monitor detecta a mudança; as coletas continuam durante a janela de
     tolerância para decidir se é a mesma live: 2 minutos desde a detecção local
     e também desde a última mensagem real, prevalecendo o prazo posterior. Essa
     contagem não usa o tempo relativo exibido pelo site. Cada nova mensagem real
     reinicia o prazo de inatividade, mas avisos automáticos e alterações em
     mensagens antigas não. Se a modelo voltar antes do encerramento, a mesma
     live continua; se voltar depois, começa outra. Atualizar a página ou sair e
     voltar à sala continua iniciando uma nova live, como já acontece hoje.
     Ao navegar para outra sala, a coleta da sala acompanhada é encerrada.
     Desmarcar esta opção desativa a automação, mas não pausa um monitoramento
     que já esteja em andamento; use “Pausar Monitor”.
     <img width="686" height="302" alt="Monitorar sala (OFF ⇄ ON)" src="https://github.com/user-attachments/assets/e58a6e9e-b22c-425e-ab01-19a3dadaf26e" />

   - Fixar: mantém o painel aberto ao clicar fora dele. Para fechá-lo, use
     “Fechar”.
     <img width="633" height="251" alt="fixa" src="https://github.com/user-attachments/assets/b2bb62fa-2179-4a40-a6d7-358f7742e3ef" />

   - Mover e redimensionar: arraste o painel pelo cabeçalho ou pela barra
     inferior. Ajuste o tamanho arrastando qualquer um dos quatro cantos.
     
     <img width="652" height="877" alt="Dimencionar" src="https://github.com/user-attachments/assets/98d74c52-8493-4d01-92a9-b40582ccebd8" />

   - Atualizar: solicita uma nova leitura dos dados disponíveis na página.
     Guardar salva os dados locais naquele momento. CSV exporta os dados em
     formato de planilha; “Limpar live” reinicia os dados da live atual.


------------------------------------------------------------------------
📂 ESTRUTURA DO PROJETO
------------------------------------------------------------------------

```text
site_monitor/
├── manifest.json            # Configuração do Manifest V3 da extensão (v5.2.2)
├── README.md                # Documentação principal do projeto
├── README.en.md             # Documentação em inglês
├── README.es.md             # Documentação em espanhol
├── reports.html             # Página dedicada aos relatórios
├── reports.css              # Estilos da página de relatórios
├── popup/
│   ├── popup.html            # Menu flutuante simplificado da barra do navegador
│   ├── popup.css             # Estilos do popup
│   └── popup.js              # Lógica de conexão do popup com a aba ativa
├── src/
│   ├── content.js            # Orquestração do monitoramento, live e navegação SPA
│   ├── background.js         # Service worker, IndexedDB, backups e ícone por aba
│   ├── core/
│   │   ├── state.js          # Estado global em memória e métricas
│   │   ├── persistence.js    # Gravação, consolidação e histórico diário
│   │   ├── configuration.js  # Padrões de inicialização e limpeza de opções temporárias
│   │   ├── backup.js         # Validação e formato dos backups JSON
│   │   ├── room-king.js      # Reconciliação do rei atual com valores de site e chat
│   │   ├── chat-activity.js  # Detecção de mensagens reais novas no chat
│   │   ├── offline-monitor.js # Detecção do estado offline e parada automática
│   │   ├── storage.js        # Interface de armazenamento via service worker
│   │   ├── ui-refresh.js     # Atualizações de UI desacopladas dos módulos de domínio
│   │   ├── user-behavior.js  # Heurísticas de comportamento atípico
│   │   └── user-classifications.js # Classificações manuais por usuário
│   ├── modules/
│   │   ├── auto-collector.js # Alternância de abas e ciclo da coleta automática
│   │   ├── events.js         # Leitura de mensagens, gorjetas, plugins e shows
│   │   ├── moderation.js     # Motor de verificação e filtragem por palavras-chave
│   │   └── parsers.js        # Extratores de DOM (metas, rei da sala, usuários, ligas)
│   ├── ui/
│   │   ├── panel.js          # Navegação, estado e orquestração do painel
│   │   ├── manual-entry-draft.js # Rascunhos de ganhos manuais
│   │   ├── manual-entry-storage.js # Persistência de ganhos manuais
│   │   ├── donor-utils.js    # Utilitários de dados de doadores
│   │   ├── panel-events-controller.js # Resumo, filtros e eventos da aba Eventos
│   │   ├── panel-report-controller.js # Estado e integração da aba Relatório
│   │   ├── panel-report-workspace.js  # Carregamento e renderização do relatório no painel
│   │   ├── panel-report-controls.js   # Controles e seletores da aba Relatório
│   │   ├── panel-template.js  # Marcação HTML do painel
│   │   ├── panel-resize.js    # Cálculo do redimensionamento pelos quatro cantos
│   │   ├── open-reports.js    # Abertura da página dedicada de relatórios
│   │   ├── chart-data.js      # Normalização e agregação de séries temporais
│   │   ├── reports-page.js    # Controles e carregamento dos relatórios
│   │   ├── reports-view.js    # Renderização dos relatórios detalhados
│   │   ├── report-charts.js   # Gráficos e controles de granularidade do relatório
│   │   ├── report-data.js     # Agregação temporal e métricas usadas nos relatórios
│   │   ├── report-view-state.js # Estado dos filtros e seleções de relatórios
│   │   ├── history/
│   │   │   └── history-table.js # Renderização da tabela de histórico
│   │   ├── users/
│   │   │   └── users-table.js # Renderização e filtros da tabela de usuários
│   │   ├── todos/
│   │   │   └── todo-list.js   # Renderização e formatação das tarefas
│   │   ├── moderation/
│   │   │   └── moderation-view.js # Renderização das listas de moderação
│   │   ├── dashboard/
│   │   │   ├── basic-charts.js # Gráficos SVG do painel
│   │   │   ├── daily-stats.js # Marcações do consolidado diário
│   │   │   └── event-summary.js # Renderização do resumo de eventos
│   │   └── export/
│   │       └── csv-export.js  # Geração e download dos relatórios em CSV
│   └── utils/
│       ├── helpers.js         # Funções utilitárias (sanitização de texto e formatadores)
│       └── i18n.js            # Traduções da interface
└── tests/                     # Testes de regressão com o runner nativo do Node.js
```

TESTES DE REGRESSÃO

   - Requer Node.js 18 ou superior. Execute `npm test` na raiz do projeto.
   - Os testes usam o runner nativo do Node.js e não adicionam dependências
     de terceiros.
   - A suíte cobre armazenamento e backups, persistência, relatórios, captura de
     eventos, comportamento e classificação de usuários, histórico do rei da
     sala e redimensionamento do painel.



------------------------------------------------------------------------
⚙️ COMO INSTALAR / ATUALIZAR NO GOOGLE CHROME / BRAVE / EDGE
------------------------------------------------------------------------

AVISO: A extensão não foi testada com uma conta de modelo. Para utilizá-la,
recomendamos acessar o Stripchat com uma conta normal de usuário.

A extensão pode ser usada sem login, mas pode não ler os eventos de Ticket
Shows corretamente: sem estar conectado, o valor do ingresso pode aparecer
em dólares em vez de tokens.

Baixar o código pelo GitHub:

   Repositório: `https://github.com/UsuarioGitQualquer/SC-MONITOR`

   - GitHub CLI:
     `gh repo clone UsuarioGitQualquer/SC-MONITOR`

   - Git:
     `git clone https://github.com/UsuarioGitQualquer/SC-MONITOR.git`

   - Baixar como ZIP pelo navegador:
     Abra `https://github.com/UsuarioGitQualquer/SC-MONITOR`, selecione
     Code > Download ZIP e extraia o arquivo.

   - Baixar e extrair como ZIP pelo PowerShell (ramo main):
     `$repo = "https://github.com/UsuarioGitQualquer/SC-MONITOR"`
     `$zip = "$HOME\Downloads\SC-Monitor.zip"`
     `Invoke-WebRequest -Uri "$repo/archive/refs/heads/main.zip" -OutFile $zip`
     `Expand-Archive -Path $zip -DestinationPath "$HOME\Downloads\SC-Monitor-source"`

   Depois de clonar ou extrair, use a pasta raiz que contém `manifest.json`
   em “Carregar sem compactação”.

1. Abra o navegador e acesse a página de extensões:
   chrome://extensions/

2. No canto superior direito, ative a chave "Modo do desenvolvedor" (Developer mode).

3. Escolha como instalar ou atualizar:
   - PRIMEIRA INSTALAÇÃO: clique em "Carregar sem compactação" (Load unpacked)
     e selecione a pasta raiz do projeto, onde `manifest.json` está diretamente.

   - ATUALIZAR SEM DESINSTALAR (recomendado): mantenha a extensão instalada e
     atualize os arquivos na mesma pasta que já está carregada no navegador.
     Se clonou o repositório, abra um terminal nessa pasta e execute `git pull`.
     Se baixou um ZIP, extraia a versão nova e copie/substitua os arquivos na
     pasta antiga, sem criar uma pasta aninhada nem mudar o caminho carregado.
     Depois, em `chrome://extensions/`, clique no ícone de atualizar (↻) do
     SC Monitor e recarregue as abas do Stripchat. Não clique em Remover: assim
     a extensão mantém a mesma identidade e seus dados locais.

   - ATUALIZAR DESINSTALANDO: antes de remover a extensão, exporte um backup
     completo em JSON pelo painel ou pela página de relatórios e guarde o
     arquivo fora do navegador. Em `chrome://extensions/`, remova o SC Monitor.
     Depois, carregue a versão nova com "Carregar sem compactação", selecionando
     a pasta raiz que contém `manifest.json`, e importe o backup. Desinstalar
     pode apagar os dados locais; sem backup, não conte com a possibilidade de
     recuperá-los.

4. Abra a página da transmissão no Stripchat e clique no ícone 📊. Se atualizou
   com a sala já aberta, abrir o popup tenta reconectar o painel; recarregar a
   aba também garante que o Stripchat carregue o código atualizado.


Habilitar uso em Janelas Anônimas (Opcional):
- Na mesma página de extensões (`chrome://extensions/`), localize o
  cartão do **SC Monitor** e clique no botão **"Detalhes"**.
- Role a página para baixo e localize a opção **"Permitir em modo anônimo"**.
- Ative a chave correspondente para permitir o uso da extensão em páginas do
  Stripchat abertas em uma janela anônima.
- Os relatórios abrem em uma janela normal para usar os dados compartilhados
  com o restante da extensão.


------------------------------------------------------------------------
🔒 PRIVACIDADE E SEGURANÇA
------------------------------------------------------------------------

- Todo o processamento de mensagens, contagem de tokens e captura de dados

  ocorre estritamente no seu navegador (Client-Side).

- O histórico fica no IndexedDB local da extensão, com a quota ampliada por
  `unlimitedStorage`. Os dados permanecem no navegador; mantenha backups externos.

- Nenhuma informação da modelo, espectadores ou chat é enviada para
  servidores externos.

- Quando o monitoramento está ativo, o avatar é carregado do CDN do Stripchat
  para compor o ícone da aba; a imagem não é encaminhada a outros servidores.

========================================================================

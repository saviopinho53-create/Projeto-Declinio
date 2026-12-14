// =============================================================================
// PROJETO: DECLÍNIO — DADOS OFICIAIS DO SISTEMA (LIVRO OFICIAL DE REGRAS)
// =============================================================================

export const DICE_STEPS = ['d4', 'd6', 'd8', 'd10', 'd12'];

export const ATTRIBUTES = [
  { id: 'fisico', name: 'Físico', short: 'FÍS', desc: 'Força muscular, vigor metabólico, impacto e combate corpo a corpo pesado.' },
  { id: 'destreza', name: 'Destreza', short: 'DES', desc: 'Agilidade, esquiva, furtividade, equilíbrio, condução e acrobacias.' },
  { id: 'acuidade', name: 'Acuidade', short: 'ACU', desc: 'Miras cirúrgicas, disparos balísticos, gazuas, armadilhas e suturas.' },
  { id: 'intelecto', name: 'Intelecto', short: 'INT', desc: 'Capacidade analítica, investigação e conhecimento técnico ou científico.' },
  { id: 'espirito', name: 'Espírito', short: 'ESP', desc: 'Firmeza psicológica contra pânico, determinação, empatia e influência.' }
];

export const ATTRIBUTE_ARRAY = ['d10', 'd8', 'd6', 'd6', 'd4'];

export const SKILLS_DATA = [
  // Físico (7)
  { id: 'laminas', name: 'Lâminas', attr: 'fisico', category: 'Físico' },
  { id: 'contundentes', name: 'Contundentes', attr: 'fisico', category: 'Físico' },
  { id: 'lancas_hastes', name: 'Lanças e Hastes', attr: 'fisico', category: 'Físico' },
  { id: 'briga', name: 'Briga', attr: 'fisico', category: 'Físico' },
  { id: 'atletismo', name: 'Atletismo', attr: 'fisico', category: 'Físico' },
  { id: 'natacao', name: 'Natação', attr: 'fisico', category: 'Físico' },
  { id: 'vigor', name: 'Vigor', attr: 'fisico', category: 'Físico' },
  // Destreza (6)
  { id: 'reflexos', name: 'Reflexos', attr: 'destreza', category: 'Destreza' },
  { id: 'furtividade', name: 'Furtividade', attr: 'destreza', category: 'Destreza' },
  { id: 'acrobacia', name: 'Acrobacia', attr: 'destreza', category: 'Destreza' },
  { id: 'conducao', name: 'Condução', attr: 'destreza', category: 'Destreza' },
  { id: 'nautica', name: 'Náutica', attr: 'destreza', category: 'Destreza' },
  { id: 'arremesso', name: 'Arremesso', attr: 'destreza', category: 'Destreza' },
  // Acuidade (10)
  { id: 'armas_curtas', name: 'Armas Curtas', attr: 'acuidade', category: 'Acuidade' },
  { id: 'armas_longas', name: 'Armas Longas', attr: 'acuidade', category: 'Acuidade' },
  { id: 'arquearia', name: 'Arquearia', attr: 'acuidade', category: 'Acuidade' },
  { id: 'percepcao', name: 'Percepção', attr: 'acuidade', category: 'Acuidade' },
  { id: 'gazuas', name: 'Gazuas', attr: 'acuidade', category: 'Acuidade' },
  { id: 'prestidigitacao', name: 'Prestidigitação', attr: 'acuidade', category: 'Acuidade' },
  { id: 'explosivos', name: 'Explosivos', attr: 'acuidade', category: 'Acuidade' },
  { id: 'armadilhas', name: 'Armadilhas', attr: 'acuidade', category: 'Acuidade' },
  { id: 'costura', name: 'Costura', attr: 'acuidade', category: 'Acuidade' },
  { id: 'pesca', name: 'Pesca', attr: 'acuidade', category: 'Acuidade' },
  // Intelecto (17)
  { id: 'investigacao', name: 'Investigação', attr: 'intelecto', category: 'Intelecto' },
  { id: 'primeiros_socorros', name: 'Primeiros Socorros', attr: 'intelecto', category: 'Intelecto' },
  { id: 'medicina', name: 'Medicina', attr: 'intelecto', category: 'Intelecto' },
  { id: 'veterinaria', name: 'Veterinária', attr: 'intelecto', category: 'Intelecto' },
  { id: 'mecanica', name: 'Mecânica', attr: 'intelecto', category: 'Intelecto' },
  { id: 'armeiro', name: 'Armeiro', attr: 'intelecto', category: 'Intelecto' },
  { id: 'carpintaria', name: 'Carpintaria', attr: 'intelecto', category: 'Intelecto' },
  { id: 'metalurgia', name: 'Metalurgia', attr: 'intelecto', category: 'Intelecto' },
  { id: 'engenharia', name: 'Engenharia', attr: 'intelecto', category: 'Intelecto' },
  { id: 'eletrica', name: 'Elétrica', attr: 'intelecto', category: 'Intelecto' },
  { id: 'tecnologia', name: 'Tecnologia', attr: 'intelecto', category: 'Intelecto' },
  { id: 'quimica', name: 'Química', attr: 'intelecto', category: 'Intelecto' },
  { id: 'biologia', name: 'Biologia', attr: 'intelecto', category: 'Intelecto' },
  { id: 'cartografia', name: 'Cartografia', attr: 'intelecto', category: 'Intelecto' },
  { id: 'sobrevivencia', name: 'Sobrevivência', attr: 'intelecto', category: 'Intelecto' },
  { id: 'culinaria', name: 'Culinária', attr: 'intelecto', category: 'Intelecto' },
  { id: 'agricultura', name: 'Agricultura', attr: 'intelecto', category: 'Intelecto' },
  // Espírito (7)
  { id: 'resiliencia', name: 'Resiliência', attr: 'espirito', category: 'Espírito' },
  { id: 'persuasao', name: 'Persuasão', attr: 'espirito', category: 'Espírito' },
  { id: 'empatia', name: 'Empatia', attr: 'espirito', category: 'Espírito' },
  { id: 'intimidacao', name: 'Intimidação', attr: 'espirito', category: 'Espírito' },
  { id: 'enganacao', name: 'Enganação', attr: 'espirito', category: 'Espírito' },
  { id: 'lidar_animais', name: 'Lidar com Animais', attr: 'espirito', category: 'Espírito' },
  { id: 'performance', name: 'Performance', attr: 'espirito', category: 'Espírito' }
];

export const ARQUETIPOS = {
  adestrador: {
    id: 'adestrador',
    name: 'Adestrador',
    skills: { lidar_animais: 'd8', sobrevivencia: 'd6', percepcao: 'd6', atletismo: 'd6' },
    abilityName: 'Companheiro Fiel',
    abilityDesc: 'Inicia com um animal treinado (cão de guarda ou rastreio, ficha de Ameaça Menor aliada: 10 PV, Guarda 8, Desl. 9m) que obedece a comandos simples por 1 ação; recebe também +1 passo para acalmar ou conter animais ferais.'
  },
  artista_marcial: {
    id: 'artista_marcial',
    name: 'Artista Marcial',
    skills: { briga: 'd8', reflexos: 'd6', atletismo: 'd6', vigor: 'd6' },
    abilityName: 'Quebra-Guarda',
    abilityDesc: 'Ao acertar um ataque desarmado utilizando a RA, o alvo perde sua Reação até o início do próximo turno e você pode se deslocar 1,5m sem gastar ações.'
  },
  acrobata: {
    id: 'acrobata',
    name: 'Acrobata',
    skills: { acrobacia: 'd8', reflexos: 'd6', atletismo: 'd6', arremesso: 'd6' },
    abilityName: 'Passo Aéreo',
    abilityDesc: 'Ao realizar a reação Esquiva com sucesso, desloca-se até 3m sem custo de ação e ignora terreno difícil por 1 ação no próximo turno.'
  },
  ator: {
    id: 'ator',
    name: 'Ator',
    skills: { performance: 'd8', enganacao: 'd6', empatia: 'd6', persuasao: 'd6' },
    abilityName: 'Máscara Social',
    abilityDesc: 'Uma vez por cena, ao falhar em um teste social, pode refazê-lo imediatamente (ou marcar 1 quadrado de Pânico para anular penalidades de Pânico em testes sociais até o fim da cena).'
  },
  bombeiro: {
    id: 'bombeiro',
    name: 'Bombeiro',
    skills: { atletismo: 'd8', primeiros_socorros: 'd6', vigor: 'd6', contundentes: 'd6' },
    abilityName: 'Arrombamento Proficiente',
    abilityDesc: 'Ignora a marcação automática de dano na Barra de Condição ao forçar passagens (Arrombar) e ganha +1 passo em Atletismo para forçar acessos ou erguer escombros.'
  },
  cacador: {
    id: 'cacador',
    name: 'Caçador',
    skills: { arquearia: 'd8', sobrevivencia: 'd6', armadilhas: 'd6', furtividade: 'd6' },
    abilityName: 'Tiro Limpo',
    abilityDesc: 'Ao executar a manobra Mirar (3 ações) a partir de posição oculta, o disparo subsequente causa +2 de dano fixo, além do benefício padrão de +1 passo.'
  },
  charlatao: {
    id: 'charlatao',
    name: 'Charlatão',
    skills: { enganacao: 'd8', empatia: 'd6', persuasao: 'd6', prestidigitacao: 'd6' },
    abilityName: 'Leitura de Fraqueza',
    abilityDesc: 'Uma vez por cena (1 ação), testa Empatia resistida contra o alvo; se obtiver êxito, identifica o maior medo ou desejo dele, garantindo +1 passo no próximo teste social contra ele.'
  },
  cientista: {
    id: 'cientista',
    name: 'Cientista',
    skills: { quimica: 'd8', biologia: 'd6', medicina: 'd6', investigacao: 'd6' },
    abilityName: 'Síntese de Campo',
    abilityDesc: 'Durante um Descanso Seguro, sintetiza sem custo adicional 1 consumível químico ou medicinal (antídoto, ácido, molotov ou fumígeno), desde que possua insumos básicos.'
  },
  criminoso: {
    id: 'criminoso',
    name: 'Criminoso',
    skills: { gazuas: 'd8', furtividade: 'd6', prestidigitacao: 'd6', laminas: 'd6' },
    abilityName: 'Golpe Sujo',
    abilityDesc: 'O primeiro ataque deferido na cena contra um alvo desavisado ou incapaz de vê-lo utiliza a RA (em vez da RB) para determinar a base do dano.'
  },
  demolidor: {
    id: 'demolidor',
    name: 'Demolidor',
    skills: { explosivos: 'd8', arremesso: 'd6', engenharia: 'd6', quimica: 'd6' },
    abilityName: 'Carga Direcionada',
    abilityDesc: 'Explosivos detonados sob seu controle causam dano dobrado contra estruturas, portas e veículos, recebendo também +1 tentativa ao desarmar artefatos.'
  },
  engenheiro: {
    id: 'engenheiro',
    name: 'Engenheiro',
    skills: { engenharia: 'd8', metalurgia: 'd6', carpintaria: 'd6', eletrica: 'd6' },
    abilityName: 'Projeto Sólido',
    abilityDesc: 'Reduz em 50% os insumos e o tempo de trabalho exigidos para erguer barricadas, reforçar acessos estruturais ou implementar melhorias na base.'
  },
  fanatico: {
    id: 'fanatico',
    name: 'Fanático',
    skills: { resiliencia: 'd8', vigor: 'd6', sobrevivencia: 'd6', contundentes: 'd6' },
    abilityName: 'Alimentado pelo Caos',
    abilityDesc: 'Toda vez que preencher um quadrado na Barra de Pânico, seu próximo ataque ou teste puramente físico recebe +1 passo.'
  },
  faz_tudo: {
    id: 'faz_tudo',
    name: 'Faz-Tudo',
    skills: { mecanica: 'd8', carpintaria: 'd6', costura: 'd6', eletrica: 'd6' },
    abilityName: 'Gambiarra',
    abilityDesc: 'Uma vez por cena (1 ação), restaura o funcionamento temporário de uma arma, ferramenta ou veículo com estado Quebrado até o final da cena.'
  },
  guarda_costas: {
    id: 'guarda_costas',
    name: 'Guarda-Costas',
    skills: { laminas: 'd8', intimidacao: 'd6', percepcao: 'd6', briga: 'd6' },
    abilityName: 'Muralha Viva',
    abilityDesc: 'Como Reação, quando um aliado em espaço adjacente for alvejado, intercepta o ataque recebendo o impacto com +1 em todos os Limiares de Dano naquele golpe.'
  },
  medico: {
    id: 'medico',
    name: 'Médico',
    skills: { medicina: 'd8', primeiros_socorros: 'd6', biologia: 'd6', resiliencia: 'd6' },
    abilityName: 'Intervenção Cirúrgica',
    abilityDesc: 'Durante um Descanso Seguro, trata um Ferimento Grave ou estabiliza doenças/infecções tratáveis usando metade dos insumos médicos; recebe também +1 passo em Medicina para cirurgias e diagnósticos complexos.'
  },
  operario: {
    id: 'operario',
    name: 'Operário',
    skills: { contundentes: 'd8', atletismo: 'd6', vigor: 'd6', lancas_hastes: 'd6' },
    abilityName: 'Impacto Demolidor',
    abilityDesc: 'Ao acertar com arma Contundente ou de Haste usando a RA (ou gastando 2 ações em um golpe pesado), empurra o alvo 1,5m e o deixa Caído; causa ainda +2 de dano fixo contra portas, barricadas e carapaças.'
  },
  paramedico: {
    id: 'paramedico',
    name: 'Paramédico',
    skills: { primeiros_socorros: 'd8', medicina: 'd6', reflexos: 'd6', conducao: 'd6' },
    abilityName: 'Triagem Sob Fogo',
    abilityDesc: 'Estabilizar um indivíduo em estado Morrendo custa apenas 1 ação (em vez de 2); ignora penalidades da Barra de Pânico ao tratar feridos.'
  },
  perseverante: {
    id: 'perseverante',
    name: 'Perseverante',
    skills: { vigor: 'd8', resiliencia: 'd6', contundentes: 'd6', atletismo: 'd6' },
    abilityName: 'Recusa em Cair',
    abilityDesc: 'Recebe +1 passo em Físico + Vigor contra Limiar Severo; uma vez por cena, pode marcar 1 de Pânico para reduzir em 1 quadrado o dano recebido na Barra de Condição.'
  },
  pescador: {
    id: 'pescador',
    name: 'Pescador',
    skills: { nautica: 'd8', pesca: 'd6', natacao: 'd6', sobrevivencia: 'd6' },
    abilityName: 'Conhecedor das Águas',
    abilityDesc: 'Em um Descanso Alerta ou Seguro próximo a rios, lagos ou costa, garante 1d4 porções de alimento fresco sem precisar testar; recebe também +1 passo em Náutica e Natação em correntezas, locais alagados ou manobras sob pressão.'
  },
  piloto: {
    id: 'piloto',
    name: 'Piloto',
    skills: { conducao: 'd8', mecanica: 'd6', nautica: 'd6', reflexos: 'd6' },
    abilityName: 'Manobra de Fuga',
    abilityDesc: 'Ao pilotar veículos motorizados ou barcos, reduz em 1 ação manobras evasivas e divide por dois o dano gerado por colisões contra ocupantes.'
  },
  policial: {
    id: 'policial',
    name: 'Policial',
    skills: { armas_curtas: 'd8', intimidacao: 'd6', investigacao: 'd6', percepcao: 'd6' },
    abilityName: 'Voz de Comando',
    abilityDesc: 'Gastando 1 ação, testa Intimidação contra a Resiliência de um alvo humano; vencendo o teste, o alvo hesita e perde 1 ação na rodada seguinte.'
  },
  politico: {
    id: 'politico',
    name: 'Político',
    skills: { persuasao: 'd8', enganacao: 'd6', empatia: 'd6', cartografia: 'd6' },
    abilityName: 'Plano Coletivo',
    abilityDesc: 'Diminui em 50% custos de negociação com facções e upgrades na base; uma vez ao dia, remove 1 quadrado de Pânico de um aliado mediante diálogo no descanso.'
  },
  professor: {
    id: 'professor',
    name: 'Professor',
    skills: { investigacao: 'd8', biologia: 'd6', cartografia: 'd6', empatia: 'd6' },
    abilityName: 'Aula Prática',
    abilityDesc: 'Em um Descanso Seguro, treina 1 aliado em perícia na qual possua d8+, permitindo que este a execute em d6 (ou com +1 passo se já treinada) até o próximo descanso.'
  },
  religioso: {
    id: 'religioso',
    name: 'Religioso',
    skills: { empatia: 'd8', resiliencia: 'd6', primeiros_socorros: 'd6', persuasao: 'd6' },
    abilityName: 'Palavras de Conforto',
    abilityDesc: 'Durante um Descanso Alerta ou Seguro, conforta até 2 sobreviventes, limpando 1 quadrado da Barra de Pânico de cada um deles.'
  },
  sobrevivencialista: {
    id: 'sobrevivencialista',
    name: 'Sobrevivencialista',
    skills: { sobrevivencia: 'd8', armadilhas: 'd6', carpintaria: 'd6', vigor: 'd6' },
    abilityName: 'Kit de Contingência',
    abilityDesc: 'Suporta +2 slots de carga sem sobrecarga e, uma vez por sessão, pode puxar da mochila um item utilitário comum (corda, fita, pilhas, isqueiro ou filtro) que faça sentido ter guardado previamente.'
  },
  soldado: {
    id: 'soldado',
    name: 'Soldado',
    skills: { armas_longas: 'd8', armeiro: 'd6', atletismo: 'd6', vigor: 'd6' },
    abilityName: 'Disciplina de Fogo',
    abilityDesc: 'Ignora a penalidade de -1 passo no 2º ataque com arma de fogo executado na mesma rodada (o 3º disparo ainda aplica -1 passo cumulativo).'
  },
  tecnico_info: {
    id: 'tecnico_info',
    name: 'Técnico em Informática',
    skills: { tecnologia: 'd8', eletrica: 'd6', investigacao: 'd6', gazuas: 'd6' },
    abilityName: 'Invasão em Camadas',
    abilityDesc: 'Em sequências de invasão de sistemas (Hacking), dispõe de +1 tentativa por Chave e anula o primeiro disparo de contramedida Antihacking diário.'
  },
  trabalhador_rural: {
    id: 'trabalhador_rural',
    name: 'Trabalhador Rural',
    skills: { agricultura: 'd8', culinaria: 'd6', lidar_animais: 'd6', lancas_hastes: 'd6' },
    abilityName: 'Colheita e Preparo',
    abilityDesc: 'Durante um Descanso Seguro, produz e conserva 1d4 porções extras de ração segura; recebe +1 passo ao empunhar ferramentas de campo como armas.'
  },
  veterinario: {
    id: 'veterinario',
    name: 'Veterinário',
    skills: { veterinaria: 'd8', lidar_animais: 'd6', medicina: 'd6', biologia: 'd6' },
    abilityName: 'Anatomia Comparada',
    abilityDesc: 'Aplica Veterinária sem penalidades para primeiros socorros em humanos e usufrui de +1 passo ao interagir ou conter animais e feras hostis.'
  },
  vigia: {
    id: 'vigia',
    name: 'Vigia',
    skills: { percepcao: 'd8', sobrevivencia: 'd6', cartografia: 'd6', armas_longas: 'd6' },
    abilityName: 'Turno Alerta',
    abilityDesc: 'Imune à condição Desprevenido; ao superar testes de emboscada com Percepção, o grupo define sua ordem de ação antes da primeira resposta do Narrador.'
  }
};

export const POSITIVE_TRAITS = [
  { id: 'estomago_ferro', name: 'Estômago de Ferro', cost: 1, type: 'positive', desc: '+1 passo em Vigor para resistir a comida deteriorada, água contaminada, venenos e toxinas ingeridas.' },
  { id: 'sono_leve', name: 'Sono Leve', cost: 1, type: 'positive', desc: '+1 passo em Percepção durante vigílias e testes reativos para despertar diante de emboscadas noturnas.' },
  { id: 'maos_rapidas', name: 'Mãos Rápidas', cost: 1, type: 'positive', desc: '1x por turno, reduz em 1 ação (mín. 0) o custo para sacar, guardar ou recarregar armamentos.' },
  { id: 'olhar_sucateiro', name: 'Olhar de Sucateiro', cost: 1, type: 'positive', desc: '+1 passo em Investigação ao vasculhar instalações em ruínas à procura de suprimentos ou pistas.' },
  { id: 'carismatico', name: 'Carismático', cost: 1, type: 'positive', desc: '+1 passo em Persuasão e Empatia ao negociar, acalmar ou causar boa primeira impressão em sobreviventes.' },
  { id: 'senso_direcao', name: 'Senso de Direção', cost: 1, type: 'positive', desc: '+1 passo em Cartografia e Sobrevivência para se orientar, ler mapas e traçar rotas seguras.' },
  { id: 'economico', name: 'Econômico', cost: 1, type: 'positive', desc: 'Aguenta 24h extras de racionamento antes de sofrer penalidades de Fome ou Sede em dias sem esforço extremo.' },
  { id: 'atletico', name: 'Atlético', cost: 2, type: 'positive', desc: 'Eleva o deslocamento base em +1,5m (+1 quadrado) por ação (7,5m/ação) e +1 passo em Atletismo para corrida e salto.' },
  { id: 'sombra_silenciosa', name: 'Sombra Silenciosa', cost: 2, type: 'positive', desc: '+1 passo em Furtividade e +1 Coordenada bônus na abertura de qualquer Cena de Furtividade.' },
  { id: 'dedos_ageis', name: 'Dedos Ágeis', cost: 2, type: 'positive', desc: '+1 passo em Gazuas e Prestidigitação, além de +1 tentativa permitida antes do rompimento de fechaduras.' },
  { id: 'olho_aguia', name: 'Olho de Águia', cost: 2, type: 'positive', desc: '+1 passo em Percepção e suprime penalidades de longa distância em Armas Longas e Arquearia.' },
  { id: 'mochileiro_nato', name: 'Mochileiro Nato', cost: 2, type: 'positive', desc: 'Expande permanentemente a capacidade de carga individual em +4 slots.' },
  { id: 'cicatrizador_rapido', name: 'Cicatrizador Rápido', cost: 2, type: 'positive', desc: 'Ao concluir qualquer Descanso Alerta ou Descanso Seguro, remove 1 quadrado adicional na Barra de Condição.' },
  { id: 'habilidoso', name: 'Habilidoso', cost: 2, type: 'positive', desc: 'Escolha 1 perícia técnica (Mecânica, Carpintaria, Metalurgia, Elétrica, Armeiro ou Costura) para receber +1 passo fixo.' },
  { id: 'voz_firme', name: 'Voz Firme', cost: 2, type: 'positive', desc: '+1 passo em Intimidação e, 1x por cena (1 ação), concede +1 passo no próximo teste de Resiliência de um aliado visível.' },
  { id: 'maos_firmes', name: 'Mãos Firmes', cost: 2, type: 'positive', desc: '+1 passo em Primeiros Socorros e Medicina ao estabilizar feridos ou tratar condições.' },
  { id: 'volante_seguro', name: 'Volante Seguro', cost: 2, type: 'positive', desc: '+1 passo em Condução e Náutica para manobras evasivas, perseguições e terreno difícil.' },
  { id: 'olhos_penumbra', name: 'Olhos na Penumbra', cost: 2, type: 'positive', desc: 'Reduz em 1 passo as penalidades por escuridão ou neblina em Percepção e ataques a alcance Curto.' },
  { id: 'sangue_frio', name: 'Sangue-Frio', cost: 3, type: 'positive', desc: '+1 passo em Resiliência contra terror e anula a marcação do primeiro quadrado da Barra de Pânico em cada cena.' },
  { id: 'pele_dura', name: 'Pele Dura', cost: 3, type: 'positive', desc: 'Aumenta todos os três Limiares de Dano em +1 permanentemente (padrão desprotegido passa a 2 / 5 / 8).' },
  { id: 'saude_ferro', name: 'Saúde de Ferro', cost: 3, type: 'positive', desc: '+1 passo em Físico + Vigor ao sofrer impactos de Limiar Severo, prevenindo sequelas e infecções.' },
  { id: 'especialista_marcial', name: 'Especialista Marcial', cost: 3, type: 'positive', desc: '+1 passo fixo em 1 perícia de combate à escolha.' },
  { id: 'reflexos_felinos', name: 'Reflexos Felinos', cost: 3, type: 'positive', desc: '+1 permanente em Guarda e +1 passo em Reflexos para Esquiva e testes contra explosões ou armadilhas.' },
  { id: 'duro_de_matar', name: 'Duro de Matar', cost: 4, type: 'positive', desc: 'Ao atingir 10/10 na Barra de Condição, estende Morrendo em +2 rodadas e retém 1 ação por turno.' }
];

export const NEGATIVE_TRAITS = [
  { id: 'sono_pesado', name: 'Sono Pesado', cost: -1, type: 'negative', desc: '-1 passo em Percepção durante turnos de sentinela e para despertar perante invasões.' },
  { id: 'estomago_fraco', name: 'Estômago Fraco', cost: -1, type: 'negative', desc: '-1 passo em Vigor para suportar alimentos duvidosos, água não tratada ou patógenos.' },
  { id: 'desorganizado', name: 'Desorganizado', cost: -1, type: 'negative', desc: 'Reduz em 2 slots a capacidade máxima de carga do inventário.' },
  { id: 'impaciente', name: 'Impaciente', cost: -1, type: 'negative', desc: '-1 passo em testes que exigem calma prolongada (Gazuas, Armadilhas, Costura, Pesca).' },
  { id: 'claustrofobico', name: 'Claustrofóbico', cost: -1, type: 'negative', desc: '-1 passo em Resiliência e Percepção dentro de túneis, porões, corredores apertados ou veículos lotados.' },
  { id: 'exposto_aberto', name: 'Exposto ao Aberto', cost: -1, type: 'negative', desc: '-1 passo em Resiliência e Percepção em áreas totalmente abertas (rodovias, campos descampados, telhados).' },
  { id: 'apetite_voraz', name: 'Apetite Voraz', cost: -1, type: 'negative', desc: 'Precisa de 1 porção extra de água ou ração após dias de marcha intensa ou combate para não acumular Fome/Sede.' },
  { id: 'fumante_ansioso', name: 'Fumante / Ansioso', cost: -2, type: 'negative', desc: 'Ficar 24h sem saciar o vício faz iniciar o próximo encontro de tensão com +1 quadrado na Barra de Pânico.' },
  { id: 'miope', name: 'Míope', cost: -2, type: 'negative', desc: 'Sem óculos funcionais, sofre -1 passo em Acuidade e checagens à distância de Percepção.' },
  { id: 'desajeitado', name: 'Desajeitado', cost: -2, type: 'negative', desc: '-1 passo em todas as rolagens de Furtividade e Acrobacia.' },
  { id: 'cicatrizacao_lenta', name: 'Cicatrização Lenta', cost: -2, type: 'negative', desc: 'Em Descanso Alerta ou Seguro, recupera 1 quadrado a menos na Barra de Condição (mín. 0 no Alerta).' },
  { id: 'antissocial', name: 'Antissocial', cost: -2, type: 'negative', desc: '-1 passo em abordagens sociais com estranhos (Persuasão e Empatia).' },
  { id: 'desastrado_maquinas', name: 'Desastrado com Máquinas', cost: -2, type: 'negative', desc: '-1 passo permanente ao operar ou consertar aparatos em Mecânica, Elétrica e Tecnologia.' },
  { id: 'pavio_curto', name: 'Pavio Curto', cost: -2, type: 'negative', desc: 'Diante de provocações ou falhas críticas, testa Resiliência (DT 8) ou age impulsivamente, sofrendo -1 passo em testes sociais na cena.' },
  { id: 'zumbido_audicao', name: 'Zumbido / Audição Fraca', cost: -2, type: 'negative', desc: '-1 passo em testes de Percepção auditiva (passos, emboscadas fora do campo de visão ou alarmes distantes).' },
  { id: 'aversao_sangue', name: 'Aversão a Sangue', cost: -2, type: 'negative', desc: '-1 passo em Primeiros Socorros e Medicina; ao lidar com ferimentos graves, testa Resiliência (DT 8) ou marca 1 quadrado de Pânico.' },
  { id: 'ruidoso', name: 'Ruidoso', cost: -2, type: 'negative', desc: '-1 passo em Furtividade e qualquer rolagem de Barulho (1d6) provocada por você atrai ameaças em 1–3 (em vez de 1–2).' },
  { id: 'assustado', name: 'Assustado', cost: -3, type: 'negative', desc: '-1 passo em Resiliência e, em falha, anota 1 quadrado extra na Barra de Pânico (total 2).' },
  { id: 'pele_fina', name: 'Pele Fina', cost: -3, type: 'negative', desc: '-1 ponto em todos os Limiares de Dano (mín. 0 no Menor; padrão desprotegido cai para 0 / 3 / 6).' },
  { id: 'saude_fragil', name: 'Saúde Frágil', cost: -3, type: 'negative', desc: '-1 passo em Físico + Vigor após sofrer um Limiar Severo.' },
  { id: 'lento', name: 'Lento', cost: -3, type: 'negative', desc: '-1,5 metro (-1 quadrado) de qualquer deslocamento padrão (4,5m por ação).' },
  { id: 'alvo_facil', name: 'Alvo Fácil', cost: -3, type: 'negative', desc: '-1 permanente em Guarda e -1 passo em Reflexos para reagir com Esquiva.' },
  { id: 'corpo_debilitado', name: 'Corpo Debilitado', cost: -4, type: 'negative', desc: 'Total da Barra de Condição reduzido para 8 quadrados (Morrendo ao atingir 8/8).' },
  { id: 'mente_atormentada', name: 'Mente Atormentada', cost: -4, type: 'negative', desc: 'Total da Barra de Pânico reduzido para 6 quadrados (crise em 3/6 e colapso em 6/6).' }
];

export const ALL_TRAITS = [...POSITIVE_TRAITS, ...NEGATIVE_TRAITS];

export const CONDITIONS_DATA = [
  { id: 'agarrado', name: 'Agarrado', desc: 'Deslocamento 0; escapa vencendo teste oposto de Físico + Briga ou Atletismo.' },
  { id: 'asfixiado', name: 'Asfixiado', desc: 'Prende o ar por Físico máx/2 rodadas; depois marca 1 quadrado de Condição/rodada.' },
  { id: 'caido', name: 'Caído', desc: '+2 no acerto corpo a corpo contra você; -2 à distância. Levantar custa 1 ação.' },
  { id: 'desprevenido', name: 'Desprevenido', desc: 'Guarda -2 e não pode usar Reações até agir pela primeira vez.' },
  { id: 'exausto', name: 'Exausto', desc: '-1 passo em testes físicos e deslocamento pela metade até Descanso Seguro.' },
  { id: 'hipotermia', name: 'Hipotermia / Hipertermia', desc: 'Deslocamento pela metade, Guarda -1 e +1 de dano antes dos Limiares.' },
  { id: 'inconsciente', name: 'Inconsciente', desc: 'Cai Caído, sem ações/reações; ataques corpo a corpo acertam automaticamente.' },
  { id: 'morrendo', name: 'Morrendo', desc: '10/10 na Condição; sobrevive Físico máx/2 rodadas; estabilizar: Primeiros Socorros (2 ações, DT 10 + último dano).' },
  { id: 'quebrado', name: 'Quebrado', desc: 'Item inutilizado até reparo com Mecânica/Engenharia ou Gambiarra.' }
];

export const SEVERE_INJURIES_TABLE = [
  { roll: 1, name: 'Hemorragia', desc: 'Marca 1 quadrado na Barra de Condição no início de cada turno até estancar (Primeiros Socorros/Medicina DT 7, 1 ação).' },
  { roll: 2, name: 'Infecção / Febre', desc: 'Impede recuperação em descansos e impõe Exausto até Antibiótico/Antídoto ou tratamento em Descanso Seguro.' },
  { roll: 3, name: 'Membro Ferido', desc: '-1 passo com o membro afetado (ou deslocamento pela metade, se perna) até tratamento em Descanso Seguro.' },
  { roll: 4, name: 'Costelas Trincadas', desc: 'Reduz todos os Limiares de Dano em -1 (mín. 0 no Menor) até tratamento em Descanso Seguro.' },
  { roll: 5, name: 'Concussão', desc: '-1 passo em Intelecto e Percepção até concluir um Descanso Seguro.' },
  { roll: 6, name: 'Cicatriz Marcante', desc: 'Marca permanente na ficha sem incapacitação contínua; concede +1 Ponto de Evolução.' }
];

export const LOCK_DURABILITIES = [
  { id: 'precaria', name: 'Precária (1–2 tent.)', min: 1, max: 2 },
  { id: 'pessimo', name: 'Péssimo Estado (3–6 tent.)', min: 3, max: 6 },
  { id: 'bom', name: 'Bom Estado (7–12 tent.)', min: 7, max: 12 },
  { id: 'otima', name: 'Ótimas Condições (15 tent.)', min: 15, max: 15 }
];

export const HACKING_LEVELS = {
  1: { name: 'Nível 1 (1–2 Chaves, até d8, sem Antihacking)', keys: 2, maxDice: 3, pool: ['d4', 'd6', 'd8'], antiCount: 0 },
  2: { name: 'Nível 2 (2 Chaves, até d10, sem Antihacking)', keys: 2, maxDice: 3, pool: ['d6', 'd8', 'd10'], antiCount: 0 },
  3: { name: 'Nível 3 (3 Chaves, até d10, Antihacking Chave 3)', keys: 3, maxDice: 4, pool: ['d4', 'd6', 'd8', 'd10'], antiCount: 1, antiFrom: 3 },
  4: { name: 'Nível 4 (4 Chaves, até d12, Antihacking Chaves 3–4)', keys: 4, maxDice: 4, pool: ['d4', 'd6', 'd8', 'd10', 'd12'], antiCount: 1, antiFrom: 3 },
  5: { name: 'Nível 5 (5 Chaves, até d20, 2x Antihacking Chaves 3–5)', keys: 5, maxDice: 4, pool: ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'], antiCount: 2, antiFrom: 3 }
};

export const CATALOG_ITEMS = [
  // Proteções (elevam Limiares de Dano e/ou Guarda)
  { id: 'traje_antimordida', name: 'Traje Anti-Mordida', category: 'Proteção', slots: 1, thresholdBonus: 1, severoExtra: 0, guardBonus: 0, prop: 'Improvisado (+1 Limiares; quebra em Limiar Severo)' },
  { id: 'protecao_leve', name: 'Proteção Leve', category: 'Proteção', slots: 1, thresholdBonus: 1, severoExtra: 0, guardBonus: 1, prop: 'Leve, Flexível (+1 Limiares, +1 Guarda)' },
  { id: 'capacete', name: 'Capacete', category: 'Proteção', slots: 1, thresholdBonus: 0, severoExtra: 1, guardBonus: 1, prop: 'Craniana (+1 Limiar Severo, +1 Guarda; acumula)' },
  { id: 'colete_policial', name: 'Colete Policial', category: 'Proteção', slots: 2, thresholdBonus: 3, severoExtra: 0, guardBonus: 0, prop: 'Blindagem (+3 Limiares; cai para +1 após 2 Severos até reparo)' },
  { id: 'protecao_pesada', name: 'Proteção Pesada', category: 'Proteção', slots: 4, thresholdBonus: 2, severoExtra: 0, guardBonus: 1, prop: 'Pesada (+2 Limiares, +1 Guarda, -1 passo Furtividade/Atletismo)' },
  { id: 'escudo', name: 'Escudo', category: 'Proteção', slots: 2, thresholdBonus: 0, severoExtra: 0, guardBonus: 2, prop: '1 mão (+2 Guarda; Reação dá Cobertura Parcial a aliado)' },
  { id: 'roupa_frio', name: 'Roupa de Frio', category: 'Proteção', slots: 2, thresholdBonus: 0, severoExtra: 0, guardBonus: 0, prop: 'Isolamento Térmico (evita Hipotermia)' },
  { id: 'mascara_gas', name: 'Máscara de Gás / Respirador', category: 'Proteção', slots: 1, thresholdBonus: 0, severoExtra: 0, guardBonus: 0, prop: 'Filtro Respiratório (esporos, fumaça e gases)' },
  { id: 'traje_quimico', name: 'Traje de Vedação Química', category: 'Proteção', slots: 2, thresholdBonus: 0, severoExtra: 0, guardBonus: 0, prop: 'Esporos fúngicos, ácidos e toxinas (-1 passo Reflexos/Furtividade)' },

  // Armas Brancas
  { id: 'soco_ingles', name: 'Soco Inglês', category: 'Arma Branca', slots: 1, dmgBonus: 1, drawCost: 1, attackCost: 1, attr: 'fisico', skill: 'briga', prop: 'Leve, Contundente' },
  { id: 'faca', name: 'Faca', category: 'Arma Branca', slots: 1, dmgBonus: 1, drawCost: 1, attackCost: 1, attr: 'fisico', skill: 'laminas', prop: 'Leve, Cortante/Perfurante, Arremesso (Curto)' },
  { id: 'martelo', name: 'Martelo', category: 'Arma Branca', slots: 1, dmgBonus: 1, drawCost: 1, attackCost: 1, attr: 'fisico', skill: 'contundentes', prop: 'Leve, Contundente, Ferramenta' },
  { id: 'machadinha', name: 'Machadinha', category: 'Arma Branca', slots: 1, dmgBonus: 1, drawCost: 1, attackCost: 1, attr: 'fisico', skill: 'laminas', prop: 'Leve, Cortante, Arremesso (Curto), Ferramenta' },
  { id: 'bastao', name: 'Bastão', category: 'Arma Branca', slots: 1, dmgBonus: 2, drawCost: 1, attackCost: 1, attr: 'fisico', skill: 'contundentes', prop: 'Contundente' },
  { id: 'pe_cabra', name: 'Pé de Cabra', category: 'Arma Branca', slots: 1, dmgBonus: 2, drawCost: 1, attackCost: 1, attr: 'fisico', skill: 'contundentes', prop: 'Contundente, Ferramenta (+1 Atletismo arrombar)' },
  { id: 'facao', name: 'Facão', category: 'Arma Branca', slots: 1, dmgBonus: 2, drawCost: 1, attackCost: 1, attr: 'fisico', skill: 'laminas', prop: 'Cortante, Ferramenta' },
  { id: 'foice', name: 'Foice', category: 'Arma Branca', slots: 1, dmgBonus: 2, drawCost: 1, attackCost: 1, attr: 'fisico', skill: 'laminas', prop: 'Cortante, Ferramenta' },
  { id: 'taco_pregos', name: 'Taco com Pregos', category: 'Arma Branca', slots: 2, dmgBonus: 2, drawCost: 2, attackCost: 1, attr: 'fisico', skill: 'contundentes', prop: 'Pesada, Improvisada' },
  { id: 'lanca', name: 'Lança', category: 'Arma Branca', slots: 2, dmgBonus: 2, drawCost: 2, attackCost: 1, attr: 'fisico', skill: 'lancas_hastes', prop: 'Perfurante, Alcance Estendido (3m/2q), Arremesso' },
  { id: 'enxada_pa', name: 'Enxada / Pá', category: 'Arma Branca', slots: 2, dmgBonus: 2, drawCost: 2, attackCost: 1, attr: 'fisico', skill: 'contundentes', prop: 'Pesada, Ferramenta' },
  { id: 'espada', name: 'Espada', category: 'Arma Branca', slots: 2, dmgBonus: 3, drawCost: 1, attackCost: 1, attr: 'fisico', skill: 'laminas', prop: 'Cortante, Aparar (Reação +1 Guarda)' },
  { id: 'machado', name: 'Machado', category: 'Arma Branca', slots: 2, dmgBonus: 3, drawCost: 2, attackCost: 1, attr: 'fisico', skill: 'laminas', prop: 'Pesada, Cortante, Ferramenta (+1 arrombar)' },
  { id: 'marreta', name: 'Marreta', category: 'Arma Branca', slots: 2, dmgBonus: 3, drawCost: 2, attackCost: 1, attr: 'fisico', skill: 'contundentes', prop: 'Pesada, Contundente, Ferramenta (+2 destruir barricadas)' },
  { id: 'serra_eletrica', name: 'Serra Elétrica', category: 'Arma Branca', slots: 3, dmgBonus: 4, drawCost: 2, attackCost: 2, attr: 'fisico', skill: 'laminas', prop: 'Pesada, Barulhenta, Combustível, Defeito (ataque 2 ações)' },

  // Armas à Distância
  { id: 'estilingue', name: 'Estilingue', category: 'Arma à Distância', slots: 1, dmgBonus: 0, cap: 1, drawCost: 1, attackCost: 1, reloadCost: 1, attr: 'acuidade', skill: 'armas_curtas', prop: 'Curto, Leve, Silenciosa' },
  { id: 'sinalizador', name: 'Sinalizador', category: 'Arma à Distância', slots: 1, dmgBonus: 1, cap: 1, drawCost: 1, attackCost: 1, reloadCost: 1, attr: 'acuidade', skill: 'armas_curtas', prop: 'Médio, Fogo, Leve, Barulhenta' },
  { id: 'besta_leve', name: 'Besta Leve', category: 'Arma à Distância', slots: 1, dmgBonus: 1, cap: 1, drawCost: 1, attackCost: 1, reloadCost: 1, attr: 'acuidade', skill: 'arquearia', prop: 'Curto, Leve, Silenciosa, Defeito' },
  { id: 'arco', name: 'Arco', category: 'Arma à Distância', slots: 2, dmgBonus: 2, cap: 1, drawCost: 1, attackCost: 1, reloadCost: 1, attr: 'acuidade', skill: 'arquearia', prop: 'Médio, Pesada, Silenciosa, Recupera Flechas' },
  { id: 'arco_composto', name: 'Arco Composto', category: 'Arma à Distância', slots: 2, dmgBonus: 3, cap: 1, drawCost: 2, attackCost: 1, reloadCost: 1, attr: 'acuidade', skill: 'arquearia', prop: 'Médio, Pesada, Silenciosa, Exige Físico d8+' },
  { id: 'besta_pesada', name: 'Besta Pesada', category: 'Arma à Distância', slots: 2, dmgBonus: 3, cap: 1, drawCost: 2, attackCost: 1, reloadCost: 1, attr: 'acuidade', skill: 'arquearia', prop: 'Médio, Pesada, Silenciosa, Defeito' },
  { id: 'pistola', name: 'Pistola', category: 'Arma à Distância', slots: 1, dmgBonus: 2, cap: 12, drawCost: 1, attackCost: 1, reloadCost: 1, attr: 'acuidade', skill: 'armas_curtas', prop: 'Curto, Leve, Semiautomática, Defeito' },
  { id: 'revolver', name: 'Revólver', category: 'Arma à Distância', slots: 1, dmgBonus: 3, cap: 6, drawCost: 1, attackCost: 1, reloadCost: 1, attr: 'acuidade', skill: 'armas_curtas', prop: 'Curto, Leve (não trava em Falha Crítica)' },
  { id: 'escopeta_serrada', name: 'Escopeta Serrada', category: 'Arma à Distância', slots: 1, dmgBonus: 4, cap: 2, drawCost: 1, attackCost: 1, reloadCost: 1, attr: 'acuidade', skill: 'armas_curtas', prop: 'Curto, Leve, Munição Pesada, Queima-Roupa (+1 até 3m)' },
  { id: 'submetralhadora', name: 'Submetralhadora', category: 'Arma à Distância', slots: 2, dmgBonus: 2, cap: 20, drawCost: 1, attackCost: 1, reloadCost: 2, attr: 'acuidade', skill: 'armas_curtas', prop: 'Curto, Rajada (4 munições = RA no dano), Defeito' },
  { id: 'carabina_caca', name: 'Carabina de Caça', category: 'Arma à Distância', slots: 2, dmgBonus: 3, cap: 6, drawCost: 1, attackCost: 1, reloadCost: 2, attr: 'acuidade', skill: 'armas_longas', prop: 'Médio, Pesada, Munição Pesada, Defeito' },
  { id: 'espingarda', name: 'Espingarda', category: 'Arma à Distância', slots: 2, dmgBonus: 4, cap: 6, drawCost: 2, attackCost: 1, reloadCost: 2, attr: 'acuidade', skill: 'armas_longas', prop: 'Curto, Pesada, Munição Pesada, Queima-Roupa (+1 até 3m)' },
  { id: 'fuzil', name: 'Fuzil', category: 'Arma à Distância', slots: 3, dmgBonus: 4, cap: 20, drawCost: 2, attackCost: 1, reloadCost: 2, attr: 'acuidade', skill: 'armas_longas', prop: 'Médio, Pesada, Munição Pesada, Defeito' },
  { id: 'rifle_precisao', name: 'Rifle de Precisão', category: 'Arma à Distância', slots: 3, dmgBonus: 4, cap: 5, drawCost: 2, attackCost: 1, reloadCost: 2, attr: 'acuidade', skill: 'armas_longas', prop: 'Longo, Pesada, Munição Pesada, Mira Telescópica' },

  // Explosivos
  { id: 'molotov', name: 'Coquetel Molotov', category: 'Explosivo', slots: 1, dmgBonus: 0, drawCost: 1, attackCost: 1, attr: 'acuidade', skill: 'explosivos', prop: '1d6 fogo/rod (3 rod), 3m (2q), Curto' },
  { id: 'granada', name: 'Granada de Fragmentação', category: 'Explosivo', slots: 1, dmgBonus: 0, drawCost: 1, attackCost: 1, attr: 'acuidade', skill: 'explosivos', prop: '2d6+4, 4,5m (3q), Reflexos DT 12 metade' },
  { id: 'mina_proximidade', name: 'Mina de Proximidade', category: 'Explosivo', slots: 1, dmgBonus: 0, drawCost: 1, attackCost: 1, attr: 'acuidade', skill: 'explosivos', prop: '2d6+4, 3m (2q), Instalação' },
  { id: 'explosivo_remoto', name: 'Explosivo Remoto', category: 'Explosivo', slots: 2, dmgBonus: 0, drawCost: 1, attackCost: 1, attr: 'acuidade', skill: 'explosivos', prop: '3d6+6, 6m (4q), Detonação Remota, Demolição' },
  { id: 'bomba_fumaca', name: 'Bomba de Fumaça', category: 'Explosivo', slots: 1, dmgBonus: 0, drawCost: 1, attackCost: 1, attr: 'acuidade', skill: 'explosivos', prop: 'Cobertura 3 rod, 4,5m (3q), -1 passo à distância' },
  { id: 'frasco_acido', name: 'Frasco de Ácido', category: 'Explosivo', slots: 1, dmgBonus: 0, drawCost: 1, attackCost: 1, attr: 'acuidade', skill: 'explosivos', prop: '1d6+2 (+1d4 próx. turno), -1 Limiares armadura' },

  // Suprimentos & Acessórios
  { id: 'kit_medico', name: 'Kit de Primeiros Socorros (3 usos)', category: 'Suprimento', slots: 2, prop: '2 ações (1 Paramédico), DT 7 limpa 2 Condição; estabiliza Morrendo' },
  { id: 'adrenalina', name: 'Injeção de Adrenalina', category: 'Suprimento', slots: 1, prop: '1 ação: limpa 2 Condição e remove Exausto na cena' },
  { id: 'antidoto', name: 'Antídoto / Antibiótico', category: 'Suprimento', slots: 1, prop: '1 ação: trata Infecção/Febre ou +1 passo em Físico + Vigor' },
  { id: 'coldre', name: 'Coldre / Bainha Tática', category: 'Acessório', slots: 0, prop: 'Equipa 1 arma Leve no corpo sem ocupar slot' },
  { id: 'bandoleira', name: 'Bandoleira Tática', category: 'Acessório', slots: 0, prop: 'Reduz em -1 slot o custo de 1 arma Pesada' },
  { id: 'mochila_tatica', name: 'Mochila Tática Reforçada', category: 'Acessório', slots: 0, prop: 'Amplia capacidade máxima de carga em +2 slots' },
  { id: 'lanterna', name: 'Lanterna Tática', category: 'Equipamento', slots: 1, prop: 'Ilumina cone 15m por 12h com 1 pilha' },
  { id: 'radio', name: 'Rádio Comunicador', category: 'Equipamento', slots: 1, prop: 'Comunicação até 3km em campo aberto' },
  { id: 'gazua', name: 'Ferramentas de Arrombamento (Gazua)', category: 'Equipamento', slots: 1, prop: 'Essencial para Gazuas; evita -1 passo improvisado' },
  { id: 'caixa_ferramentas', name: 'Caixa de Ferramentas Básica', category: 'Equipamento', slots: 2, prop: 'Necessária para reparos e consertos de itens Quebrados' },
  { id: 'supressor', name: 'Supressor / Silenciador', category: 'Acessório', slots: 1, prop: 'Abafa disparos (improvisados quebram em 1d6 tiros ou Falha Crítica)' },
  { id: 'galao_combustivel', name: 'Galão de Combustível (2 Cargas)', category: 'Suprimento', slots: 2, prop: '2 Cargas para veículos, Serra Elétrica ou Molotovs' },
  { id: 'corda_gancho', name: 'Corda com Gancho (15m)', category: 'Equipamento', slots: 1, prop: '+1 Dado de Equilíbrio ou +2 Atletismo para escalar' },
  { id: 'kit_acampamento', name: 'Kit de Acampamento', category: 'Equipamento', slots: 2, prop: '+1 passo em Intelecto + Sobrevivência para abrigo/fogo/água' },
  { id: 'binoculo', name: 'Binóculo', category: 'Equipamento', slots: 1, prop: '+2 em Percepção e Investigação à distância' },
  { id: 'kit_reparo_protecao', name: 'Kit de Reparo de Proteções', category: 'Equipamento', slots: 1, prop: 'Restaura Limiares de Colete/Traje em Descanso (DT 10)' },
  { id: 'aljava', name: 'Aljava (até 50 flechas/virotes)', category: 'Acessório', slots: 1, prop: 'Agrupa até 50 projéteis em 1 slot' },
  { id: 'bolsa_pedras', name: 'Bolsa de Pedras (até 50 pedras)', category: 'Acessório', slots: 1, prop: 'Agrupa até 50 pedras de estilingue em 1 slot' },
  { id: 'racao_comida', name: 'Ração de Comida (1 unid.)', category: 'Consumível', slots: 0.1, prop: '1 slot a cada 10 unidades; supre 1 dia de comida' },
  { id: 'agua_potavel', name: 'Água Potável (1 unid.)', category: 'Consumível', slots: 0.1, prop: '1 slot a cada 10 unidades; supre 1 dia de água' },
  { id: 'municao_leve', name: 'Munições Leves (1 unid.)', category: 'Munição', slots: 0.1, prop: '1 slot a cada 10; pistolas, revólveres e SMGs' },
  { id: 'municao_pesada', name: 'Munições Pesadas (1 unid.)', category: 'Munição', slots: 0.1, prop: '1 slot a cada 10; fuzis, espingardas e rifles' },
  { id: 'material_sucata', name: 'Materiais / Sucata (1 unid.)', category: 'Material', slots: 0.1, prop: '1 slot a cada 10; conserto, crafting e assentamento' }
];

export const NPC_RELATION_STAGES = [
  { id: 'hostil', name: '1. Hostil', desc: 'Testes sociais -1 passo; recusa ajuda; patrulhas atacam à vista.' },
  { id: 'desconfiado', name: '2. Desconfiado', desc: 'Padrão de estranhos; exige provas; DT +2 em Persuasão e favores.' },
  { id: 'neutro', name: '3. Neutro', desc: 'DT padrão; aceita escambo justo (1 para 1 em itens equivalentes).' },
  { id: 'cooperativo', name: '4. Cooperativo', desc: 'Informações úteis, abrigo seguro e acesso à oficina/enfermaria.' },
  { id: 'leal', name: '5. Leal', desc: 'Pode usar Ajudar, enviar reforços e ceder suprimentos em emergência.' }
];

export const SETTLEMENT_SIZES = {
  abrigo: { name: 'Abrigo Improvisado', maxPop: 10, maxImpr: 3 },
  base: { name: 'Base Consolidada', maxPop: 25, maxImpr: 6 },
  comunidade: { name: 'Comunidade Fortificada', maxPop: 60, maxImpr: 10 }
};

export const SETTLEMENT_LOCATIONS = {
  rural: { name: 'Zona Rural / Fazenda', initSec: 2, bonus: '+2 Suprimentos/ciclo' },
  urbano: { name: 'Prédio Urbano (Escola/Hospital)', initSec: 4, bonus: 'Boa estrutura defensiva; atrai hordas' },
  militar: { name: 'Delegacia / Base Militar', initSec: 5, bonus: 'Fácil fortificar; atrai facções rivais' },
  movel: { name: 'Acampamento Móvel (Comboio)', initSec: 3, bonus: 'Muda de região por 2 Combustível (máx. 2 Melhorias)' }
};

export const SETTLEMENT_IMPROVEMENTS = [
  { id: 'horta', name: 'Horta / Estufa', cost: 4, skill: 'Agricultura', effect: '+2 Suprimentos/ciclo' },
  { id: 'purificador', name: 'Purificador de Água', cost: 4, skill: 'Química / Engenharia', effect: '+2 Suprimentos/ciclo; previne doenças' },
  { id: 'barricadas', name: 'Barricadas e Torres', cost: 6, skill: 'Engenharia', effect: '+2 Segurança; +1 passo Percepção vigia' },
  { id: 'enfermaria', name: 'Enfermaria', cost: 6, skill: 'Medicina', effect: '+1 passo Medicina; trata Ferimentos Severos' },
  { id: 'oficina', name: 'Oficina / Forja', cost: 6, skill: 'Mecânica / Armeiro', effect: 'Repara Quebrados; fabrica munição/armas' },
  { id: 'gerador', name: 'Gerador / Painéis Solares', cost: 8, skill: 'Elétrica / Engenharia', effect: '+1 Segurança e +1 Moral' },
  { id: 'capela', name: 'Área Comum / Capela', cost: 4, skill: 'Empatia / Performance', effect: '+2 Moral; limpa +1 quadrado de Pânico no Descanso Seguro' },
  { id: 'armazem', name: 'Armazém Reforçado', cost: 6, skill: 'Engenharia', effect: 'Protege estoques contra roubos e incêndios' }
];

export const SETTLEMENT_EVENTS = [
  { roll: 1, name: 'Cerco de Horda', desc: 'Uma horda se aproxima dos muros (exige defesa ou evacuação).' },
  { roll: 2, name: 'Saqueadores ou Facção Rival', desc: 'Humanos armados exigem tributo, invadem ou propõem acordo arriscado.' },
  { roll: 3, name: 'Surto de Doença', desc: 'Contaminação no abrigo (exige Medicina ou Antídotos; sem tratamento, Moral -2).' },
  { roll: 4, name: 'Conflito Interno ou Furto', desc: 'Briga ou sumiço de 1d4 Suprimentos (Investigação ou Empatia).' },
  { roll: 5, name: 'Clima Extremo ou Estrago', desc: 'Tempestade ou falha estrutural reduz Segurança em -1 até reparo.' },
  { roll: 6, name: 'Refugiados Pedindo Abrigo', desc: '1d4 feridos pedem entrada (aceitar aumenta consumo; recusar: Moral -1).' },
  { roll: 7, name: 'Comerciante Itinerante', desc: 'Oportunidade de escambo justo de Suprimentos, Materiais ou informações.' },
  { roll: 8, name: 'Sinal de Rádio', desc: 'Transmissão revela depósito, pedido de socorro ou gancho de expedição.' },
  { roll: 9, name: 'Colheita ou Achado Inesperado', desc: 'Moradores produzem ou encontram +2 Suprimentos ou +2 Materiais.' },
  { roll: 10, name: 'Semana de Paz', desc: 'Nenhum incidente grave; a comunidade respira aliviada (+1 Moral).' }
];

export const ROAD_EVENTS = [
  '1. Tempestade / Chuva Ácida (-1 passo Percepção e disparos médios/longos; abrigo em 1h).',
  '2. Onda de Frio ou Calor Extremo (risco de Hipotermia/Hipertermia; dobro de água no calor).',
  '3. Bloqueio na Rodovia (desvio +1 Combustível ou Físico+Atletismo / Intelecto+Mecânica).',
  '4. Patrulha ou Bando na Estrada (1d4 Saqueadores ou 1 Horda Pequena).',
  '5. Comboio de Comerciantes (iniciam Desconfiados na Escala de Relação).',
  '6. Sinal de Rádio / Pedido de Socorro (sobreviventes presos ou depósito).',
  '7. Veículo / Acidente Recente (1d3 Combustível ou 1d4 Materiais; possíveis infectados).',
  '8. Zona Contaminada / Fumaça Tóxica (exige Máscara de Gás, Traje de Vedação ou desvio).',
  '9. Animal Feral ou Matilha (1d3 Cães Ferais ou predador seguindo rastro).',
  '10. Acampamento Abandonado (1d4 Rações/Águas e pista recente).',
  '11. Pane Mecânica / Pneu Furado (Intelecto + Mecânica DT 10 ou Gambiarra).',
  '12. Caminho Livre e Mirante Seguro (+1 passo no próximo teste de Sobrevivência/Percepção).'
];

export const APOCALYPSE_STYLES = [
  { id: 'tlou', name: '1. Praga Fúngica', summary: 'Mordidas e esporos em locais fechados (Máscara de Gás vital; Físico + Vigor). Sem cura. Corredores, Espreitadores, Estaladores (som) e Baiacus.' },
  { id: 'twd', name: '2. Praga Latente e Hordas', summary: 'Todos já estão infectados (quem morre sem destruir o cérebro reanima). Mordida letal (só amputação imediata freia). Hordas e facções humanas.' },
  { id: 'dead_island', name: '3. Surto Mutagênico', summary: 'Surto viral rápido com variantes agressivas (Corredores Frenéticos, Brutamontes, Inchados Explosivos, Gritadores) e combate corpo a corpo visceral.' },
  { id: 'cura', name: '4. Praga Tratável (Cenário com Cura)', summary: 'Existe cura/antiviral raro capaz de reverter estágios iniciais (Antídoto, Enfermaria e Medicina/Química em Descanso Seguro).' }
];

export const THREAT_CHASSIS = {
  menor: { name: 'Menor', pv: 10, pp: 0, guard: 7, atkDice: 'd6+d6', dmgText: 'RB+1 (3 fixo)', fixedDmg: 3, perc: '1d6', maxTraits: 1 },
  perigosa: { name: 'Perigosa', pv: 20, pp: 1, guard: 9, atkDice: 'd8+d8', dmgText: 'RB+2 (5 fixo)', fixedDmg: 5, perc: '2d6', maxTraits: 2 },
  brutal: { name: 'Brutal / Alfa', pv: 38, pp: 2, guard: 10, atkDice: 'd10+d8', dmgText: 'RB+3 (7 fixo)', fixedDmg: 7, perc: '2d8', maxTraits: 3 },
  colossal: { name: 'Colossal / Chefe', pv: 70, pp: 3, guard: 11, atkDice: 'd12+d10', dmgText: 'RB+4 (9 fixo)', fixedDmg: 9, perc: '2d10', maxTraits: 4 }
};

export const THREAT_PROFILES = {
  instintivo: { name: 'Instintivo', desc: 'Avança em linha reta sobre o som ou alvo mais próximo; nunca recua.' },
  oportunista: { name: 'Oportunista', desc: 'Ataca alvos isolados, caídos ou recarregando; recua se em desvantagem.' },
  calculista: { name: 'Calculista', desc: 'Busca cobertura, coordena aliados e flanqueia feridos.' }
};

export const THREAT_TRAITS = [
  { id: 'recusa_cair', name: 'Recusa em Cair', cat: 'Físico', desc: 'Em 0 PV continua agindo; role 1d6 cumulativo por golpe (1d6, 2d6...); cai se sair 6.' },
  { id: 'agarrao_mortal', name: 'Agarrão Mortal', cat: 'Físico', desc: 'Ao acertar corpo a corpo, alvo fica Agarrado (Físico + Briga/Atletismo).' },
  { id: 'carapaca', name: 'Carapaça / Blindagem', cat: 'Físico', desc: '+2 PP Permanentes; ignora 1 de dano de armas leves ou improvisadas.' },
  { id: 'veloz', name: 'Veloz', cat: 'Físico', desc: 'Deslocamento 9m (6q) por ação; não sofre ataques de oportunidade.' },
  { id: 'investida_brutal', name: 'Investida Brutal', cat: 'Físico', desc: 'Mover 4,5m+ em linha reta soma +1d4 no dano e derruba (Caído).' },
  { id: 'emboscador', name: 'Emboscador', cat: 'Físico', desc: 'Começa oculto; primeiro golpe contra Desprevenido usa RA no dano.' },
  { id: 'regeneracao', name: 'Regeneração', cat: 'Físico', desc: 'Recupera 2 PV no início da ativação (anulada por fogo/explosivo).' },
  { id: 'mordida_infecciosa', name: 'Mordida Infecciosa', cat: 'Infecção', desc: 'Ao marcar Condição, pede Físico + Vigor (DT 10): falha marca 1 Pânico e impõe Exausto.' },
  { id: 'cuspe_corrosivo', name: 'Cuspe Corrosivo', cat: 'Infecção', desc: 'Ataque Curto que reduz em -1 os Limiares de armaduras atingidas.' },
  { id: 'instavel_inchado', name: 'Instável / Inchado', cat: 'Infecção', desc: 'Em 0 PV explode em 3m (2d6 dano, Reflexos DT 10 metade + Resiliência DT 10 p/ Pânico).' },
  { id: 'grito_atrator', name: 'Grito Atrator', cat: 'Infecção', desc: '1 ação: Resiliência DT 10 (1 Pânico) em 9m e atrai 1d4 Menores em 1d4 rodadas.' },
  { id: 'esporos_toxicos', name: 'Esporos / Nuvem Tóxica', cat: 'Infecção', desc: 'Adjacentes fazem Físico + Vigor (DT 10) ou ficam Asfixiados.' },
  { id: 'peconha', name: 'Peçonha / Veneno', cat: 'Feral', desc: 'Ao marcar Condição, Físico + Vigor (DT 10) ou 1d4/turno / Exausto.' },
  { id: 'matilha', name: 'Instinto de Matilha', cat: 'Feral', desc: '+1 ataque e dano por animal aliado adjacente (máx. +3).' },
  { id: 'faro_agucado', name: 'Faro Aguçado', cat: 'Feral', desc: 'Ignora camuflagem; +1 dado de Percepção em Furtividade.' },
  { id: 'bote_feral', name: 'Bote Feral', cat: 'Feral', desc: 'Mover 3m antes de acertar derruba (Caído) e agarra pela mordida.' },
  { id: 'presenca_aterradora', name: 'Presença Aterradora', cat: 'Psicológico', desc: 'Espírito + Resiliência (DT 10/13): falha marca 1 quadrado de Pânico (2 em Colossal).' },
  { id: 'imune_dor', name: 'Imune à Dor', cat: 'Psicológico', desc: 'Ignora ferimentos, intimidação e efeitos mentais; só para em 0 PV.' },
  { id: 'atirador_disciplinado', name: 'Atirador Disciplinado', cat: 'Humano', desc: 'Porta arma à distância e busca Cobertura Parcial (+2 Guarda).' },
  { id: 'saqueador_covarde', name: 'Saqueador Covarde', cat: 'Humano', desc: 'Abaixo de 50% PV tenta fugir ou se render (-1 passo contra Intimidação).' },
  { id: 'lider_bando', name: 'Líder de Bando', cat: 'Humano', desc: '1 ação: 2 aliados Menores movem 3m ou ganham +1 no próximo ataque.' },
  { id: 'fogo_cobertura', name: 'Fogo de Cobertura', cat: 'Humano', desc: 'Dispara para impor -1 passo no próximo ataque dos alvos visíveis.' }
];

export const BESTIARY_PRESETS = [
  { name: 'Infectado Errante', tier: 'menor', profile: 'instintivo', pv: 10, pp: 0, guard: 7, move: '4,5m (3q)', atk: 'd6+d6 (RB+1 / 3 fixo)', traits: ['mordida_infecciosa', 'imune_dor'], tactic: 'Avança em linha reta sobre o som ou alvo mais próximo.' },
  { name: 'Corredor', tier: 'perigosa', profile: 'instintivo', pv: 18, pp: 0, guard: 9, move: '9m (6q)', atk: 'd8+d8 (RB+2 / 5 fixo)', traits: ['veloz', 'agarrao_mortal'], tactic: 'Flanqueia e agarra alvos isolados ou recarregando.' },
  { name: 'Inchado', tier: 'perigosa', profile: 'calculista', pv: 24, pp: 1, guard: 8, move: '4,5m (3q)', atk: 'd8+d8 (RB+2 / 5 fixo)', traits: ['instavel_inchado', 'grito_atrator'], tactic: 'Aproxima-se para explodir junto ao grupo e grita no início da cena.' },
  { name: 'Brutamontes Mutante', tier: 'brutal', profile: 'instintivo', pv: 42, pp: 4, guard: 10, move: '6m (4q)', atk: 'd10+d8 (RB+3 / 7 fixo)', traits: ['carapaca', 'investida_brutal', 'recusa_cair', 'presenca_aterradora'], tactic: 'Derruba a linha de frente e abre brechas em barricadas.' },
  { name: 'Saqueador de Estrada', tier: 'menor', profile: 'oportunista', pv: 12, pp: 0, guard: 9, move: '6m (4q)', atk: 'Pistola d8+d6 (RB+2 / 4 fixo)', traits: ['atirador_disciplinado', 'saqueador_covarde'], tactic: 'Usa cobertura parcial e foge se perder metade do bando.' },
  { name: 'Cão Feral', tier: 'menor', profile: 'oportunista', pv: 10, pp: 0, guard: 8, move: '9m (6q)', atk: 'd6+d6 (RB+1 / 3 fixo)', traits: ['veloz', 'matilha', 'faro_agucado'], tactic: 'Caça em grupo, cerca alvos feridos e evita confrontos frontais sozinho.' },
  { name: 'Estalador / Predador Cego', tier: 'perigosa', profile: 'instintivo', pv: 22, pp: 1, guard: 8, move: '6m (4q)', atk: 'd8+d8 (RB+3 / 6 fixo)', traits: ['agarrao_mortal', 'imune_dor', 'mordida_infecciosa'], tactic: 'Ignora visão, persegue qualquer ruído e tenta agarrar imediatamente quem fizer barulho.' },
  { name: 'Atirador de Facção', tier: 'perigosa', profile: 'calculista', pv: 18, pp: 2, guard: 10, move: '6m (4q)', atk: 'Carabina d8+d8 (RB+3 / 5 fixo)', traits: ['atirador_disciplinado', 'fogo_cobertura'], tactic: 'Mantém distância média atrás de cobertura parcial e suprime quem tentar flanquear.' },
  { name: 'Líder Saqueador', tier: 'brutal', profile: 'calculista', pv: 34, pp: 2, guard: 10, move: '6m (4q)', atk: 'Espingarda/Facão d10+d8 (RB+3 / 7 fixo)', traits: ['lider_bando', 'atirador_disciplinado', 'recusa_cair'], tactic: 'Coordena saqueadores menores, foca em alvos expostos e só recua se perder todo o grupo.' },
  { name: 'Horda Pequena (8–12 Infectados)', tier: 'brutal', profile: 'instintivo', pv: 40, pp: 0, guard: 8, move: '4,5m (3q)', atk: 'd8+d8 em área (RB+2 / 5 fixo; 2x dano de fogo/explosivo)', traits: ['agarrao_mortal', 'imune_dor'], tactic: 'Avança em massa ocupando 3x3m; dispersa ao cair abaixo de 10 PV. Sofre dano dobrado de fogo, explosivos e atropelamentos.' },
  { name: 'Horda Média (15–25 Infectados)', tier: 'colossal', profile: 'instintivo', pv: 75, pp: 0, guard: 8, move: '4,5m (3q)', atk: 'd10+d8 em área (RB+3 / 7 fixo; 2x dano de fogo/explosivo)', traits: ['agarrao_mortal', 'imune_dor', 'presenca_aterradora'], tactic: 'Cerca veículos e derruba barricadas comuns em 2 rodadas. Armas de alvo único causam dano normal; área/fogo causam dano dobrado.' },
  { name: 'Titã / Abominação Colossal', tier: 'colossal', profile: 'instintivo', pv: 72, pp: 4, guard: 10, move: '6m (4q)', atk: 'd12+d10 (RB+4 / 9 fixo)', traits: ['carapaca', 'investida_brutal', 'presenca_aterradora', 'recusa_cair'], tactic: 'Rompe paredes e veículos estacionados; exige foco coordenado, explosivos ou armadilhas pesadas.' },
  { name: 'Rei dos Esporos (Colossal)', tier: 'colossal', profile: 'calculista', pv: 64, pp: 3, guard: 9, move: '4,5m (3q)', atk: 'd10+d10 + Nuvem (RB+4 / 8 fixo)', traits: ['esporos_toxicos', 'grito_atrator', 'regeneracao', 'presenca_aterradora'], tactic: 'Domina áreas fechadas; libera nuvem de esporos (exige Máscara de Gás) e chama 1d4 infectados menores.' },
  { name: 'Comboio Blindado de Facção', tier: 'colossal', profile: 'calculista', pv: 60, pp: 4, guard: 11, move: '12m (8q)', atk: 'Carabinas/Atropelamento d10+d8 (RB+4 / 8 fixo)', traits: ['carapaca', 'atirador_disciplinado', 'fogo_cobertura'], tactic: 'Caminhonete reforçada com 4 combatentes; só para se o motor/pneus forem neutralizados ou o motorista cair.' }
];

export const WEAPON_RANGES = [
  { name: 'Corpo a Corpo', dist: 'Até 1,5m (1q)', desc: 'Combate adjacente. Armas com Alcance Estendido atingem até 3m (2q).' },
  { name: 'Curto', dist: 'Até 9m (6q)', desc: 'Pistolas, revólveres, escopetas, arremessos e explosivos lançados.' },
  { name: 'Médio', dist: 'Até 24m (16q)', desc: 'Arcos, bestas pesadas, carabinas e fuzis em troca de tiros tática.' },
  { name: 'Longo', dist: 'Até 60m+ (40q+)', desc: 'Disparos de precisão em áreas abertas, telhados e rodovias.' }
];

export const WEAPON_PROPERTIES = [
  { name: 'Barulhenta', desc: 'Ativa automaticamente a Regra de Barulho em áreas urbanas ou fechadas.' },
  { name: 'Combustível', desc: 'Consome 1 Carga de Combustível por cena de uso intenso.' },
  { name: 'Defeito', desc: 'Em Falha Crítica, a arma trava ou emperra e exige 1 ação para destravar.' },
  { name: 'Ferramenta', desc: 'Auxilia tarefas de campo, reparo ou arrombamento com o bônus indicado.' },
  { name: 'Improvisada', desc: 'Entra automaticamente em estado Quebrado ao rolar uma Falha Crítica.' },
  { name: 'Incendiária', desc: 'Incendeia o alvo ou área, causando 1d6 de dano de fogo/rodada até apagar (1 ação).' },
  { name: 'Leve', desc: 'Empunhada com 1 mão; cabe em Coldre ou Bainha Tática ocupando 0 slots.' },
  { name: 'Mira Telescópica', desc: 'Ao usar Mirar (3 ações), concede +2 no acerto além do +1 passo em Médio/Longo.' },
  { name: 'Munição Pesada', desc: 'Consome Munições Pesadas, controladas separadamente das Munições Leves.' },
  { name: 'Pesada', desc: 'Exige 2 mãos; Bandoleira Tática reduz em -1 slot o peso na carga.' },
  { name: 'Recupera Flechas', desc: 'Após o combate, recupera metade das flechas disparadas (arredondado para baixo).' },
  { name: 'Semiautomática', desc: 'Permite múltiplos disparos no turno, seguindo a penalidade normal de ataques múltiplos.' },
  { name: 'Silenciosa', desc: 'Não ativa a Regra de Barulho e preserva ocultação em Cenas de Furtividade.' }
];

export const VEHICLES_DATA = [
  { id: 'moto', name: 'Motocicleta', maxPv: 12, pp: 0, passengers: '2', slots: 6, move: '18m (12q)', impact: '+2', skill: 'Condução', traits: 'Aberta (sem cobertura); +1 passo em Condução para cruzar bloqueios.' },
  { id: 'carro', name: 'Carro de Passeio', maxPv: 24, pp: 1, passengers: '5', slots: 25, move: '15m (10q)', impact: '+4', skill: 'Condução', traits: 'Cobertura Parcial (+2 Guarda); consumo padrão (1 Carga/trecho).' },
  { id: 'suv', name: 'Caminhonete / SUV', maxPv: 32, pp: 2, passengers: '5 (+3)', slots: 40, move: '15m (10q)', impact: '+5', skill: 'Condução', traits: 'Tração 4x4 (ignora lama e terreno difícil); 3 extras na caçamba exposta.' },
  { id: 'van', name: 'Van / Ambulância', maxPv: 36, pp: 2, passengers: '8', slots: 60, move: '12m (8q)', impact: '+5', skill: 'Condução', traits: 'Espaço interno permite Primeiros Socorros em movimento sem penalidade.' },
  { id: 'caminhao', name: 'Caminhão / Ônibus', maxPv: 55, pp: 4, passengers: '12+', slots: 100, move: '10,5m (7q)', impact: '+7', skill: 'Condução', traits: 'Pesado (-1 passo em curvas fechadas); rompe barricadas e Hordas Pequenas.' },
  { id: 'barco', name: 'Barco / Lancha', maxPv: 22, pp: 1, passengers: '6', slots: 30, move: '15m (10q)', impact: '+3', skill: 'Náutica', traits: 'Opera em rios e costa (Destreza + Náutica); ignora bloqueios terrestres.' }
];

export const GM_WEATHER_EVENTS = [
  '1. Neblina Densa — Visibilidade reduzida a alcance Curto (9m); -1 passo em Percepção visual e disparos Médios/Longos.',
  '2. Chuva Forte / Temporal — Ruído constante encobre passos (+1 passo em Furtividade), mas dificulta ouvir ameaças e apagar fogo.',
  '3. Calor Escaldante — Consumo de água dobrado na marcha; esforço físico prolongado pede Físico + Vigor (DT 8) contra Fadiga.',
  '4. Noite Sem Lua / Escuridão Total — Sem lanterna ou fonte de luz, testes visuais sofrem -2 passos e ameaças atacam de surpresa.',
  '5. Vento Cortante & Poeira — Derruba fogueiras abertas, espalha cinzas/esporos e impõe -1 passo em disparos Longos.',
  '6. Garoa Fria & Umidade — Risco de Hipotermia se dormir sem abrigo seco; superfícies metálicas e telhados ficam escorregadios.',
  '7. Silêncio Opressor — Nenhum som de fauna ou vento; qualquer ruído ecoa longe (Barulho atrai ameaças em 1–3 no 1d6 nesta cena).',
  '8. Céu Limpo & Ar Seco — Clima estável; +1 passo em testes de Navegação/Sobrevivência para orientar-se ou avistar fumaça ao longe.'
];

export const GM_DANGER_SIGNS = [
  '1. Marcas de Arrasto Frescas — Rastro escuro sumindo por uma porta entreaberta ou escada.',
  '2. Alarme ou Rádio ao Longe — Som repetitivo ecoando a alguns quarteirões e atraindo infectados.',
  '3. Fumaça de Fogueira Recente — Alguém acampou aqui há menos de uma hora; brasas ainda quentes.',
  '4. Corpo Ainda Morno — Vítima recente de ataque humano ou animal; o responsável pode estar perto.',
  '5. Armadilha Improvisada — Fio de latas, vidro espalhado ou laço tensionado na entrada principal.',
  '6. Pegadas Múltiplas na Lama — Grupo organizado (4–6 pessoas) passou em fila recentemente.',
  '7. Vidro Quebrado Há Pouco — Estilhaços limpos sobre a poeira; acesso forçado de dentro para fora.',
  '8. Cães ou Aves Agitados — Animais fugindo de uma direção específica antes mesmo do grupo ver o perigo.',
  '9. Sussurro / Batida Seca — Ruído abafado vindo de trás de uma parede, porta trancada ou porão.',
  '10. Símbolo de Facção Fresco — Tinta ainda úmida marcando território, aviso de quarentena ou emboscada.'
];

export const GM_LOCATIONS = {
  types: [
    'Posto de Combustível',
    'Clínica / UPA de Bairro',
    'Galpão Industrial',
    'Escola Pública',
    'Supermercado Saqueado',
    'Delegacia / Posto Policial',
    'Farmácia de Esquina',
    'Viaduto / Trecho de Rodovia',
    'Oficina Mecânica',
    'Prédio Residencial',
    'Estação de Metrô / Trem',
    'Igreja / Centro Comunitário',
    'Armazém Agrícola',
    'Hotel de Beira de Estrada',
    'Torre de Rádio / Antena',
    'Depósito de Ferragens'
  ],
  states: [
    'Escuro e parcialmente alagado',
    'Barricado por dentro com móveis pesados',
    'Estrutura instável com rachaduras e entulho',
    'Incendiado recentemente (cheiro forte de fuligem)',
    'Ar viciado / bolsões de esporos ou mofo denso',
    'Intacto demais — estranhamente silencioso',
    'Tomado por vegetação e infiltrações',
    'Revirado às pressas, como se alguém tivesse fugido',
    'Gerador falhando com luzes piscando',
    'Vidraças estouradas e vento atravessando tudo'
  ],
  complications: [
    'Ninho adormecido de infectados no fundo do local',
    'Dupla de saqueadores de vigia no andar superior',
    'Armadilhas sonoras de lata e arame nos acessos',
    'Predador solitário ou cão feral à espreita',
    'Teto ou piso ameaçando ceder sob peso ou impacto',
    'Porta principal travada ou tranca reforçada (exige ferramenta)',
    'Grupo rival chegando pelo lado oposto em poucos minutos',
    'Cacos de vidro e ferragens no chão (risco alto de Barulho)',
    'Fumaça densa ou vazamento químico exigindo proteção',
    'Saída bloqueada — só há uma rota estreita de fuga'
  ],
  hooks: [
    'Bilhete ou diário pedindo socorro em um ponto próximo',
    'Rádio portátil captando uma transmissão fraca e cortada',
    'Mapa rabiscado na parede marcando uma rota segura (ou armadilha)',
    'Sobrevivente ferido escondido num armário ou depósito',
    'Veículo aparentemente inteiro estacionado, mas sem bateria ou chave',
    'Mochila largada às pressas com sinais de quem saiu há minutos',
    'Mensageiro caído carregando um recado para outra comunidade',
    'Porta trancada com batidas ou respiração do outro lado',
    'Marca de facção pintada indicando ponto de troca ou aviso',
    'Pista diretamente ligada a um NPC ou facção que o grupo já conhece'
  ]
};

export const GM_QUICK_NPCS = {
  names: [
    'Renato', 'Camila', 'Tadeu', 'Soraia', 'Breno', 'Nádia',
    'Cássio', 'Lívia', 'Gerson', 'Helena', 'Rui', 'Marta',
    'Vitor', 'Eliane', 'Davi', 'Raquel', 'Sérgio', 'Clara'
  ],
  roles: [
    'Ex-paramédico(a)', 'Mecânico(a) de estrada', 'Batedor(a) solitário(a)',
    'Ex-vigilante', 'Líder de pequeno abrigo', 'Mensageiro(a) de facção',
    'Técnico(a) de rádio', 'Sucateiro(a)', 'Professor(a) improvisado(a)',
    'Caçador(a) urbano(a)', 'Motorista de comboio', 'Fugitivo(a) de comunidade'
  ],
  traits: [
    'Olhar atento, nunca vira as costas para a porta',
    'Fala baixo e rápido, sempre checando o relógio',
    'Tosse seca e mãos trêmulas de cansaço',
    'Calmo(a) demais para a situação ao redor',
    'Cicatriz recente no rosto e postura defensiva',
    'Educado(a), mas mantém a mão perto da arma',
    'Carrega um rádio desligado pendurado no ombro',
    'Desconfia de grupos grandes, prefere falar com uma só pessoa'
  ],
  motives: [
    'Precisa de remédio ou curativo para alguém escondido perto',
    'Busca abrigo seguro antes do anoitecer',
    'Quer trocar informação de rota por água ou munição',
    'Está fugindo de saqueadores que o(a) rastreiam',
    'Procura um familiar desaparecido há semanas',
    'Quer confirmar se a área está limpa antes de chamar seu grupo',
    'Esconde um segredo sobre o local onde os personagens estão',
    'Precisa consertar um veículo quebrado a poucos quarteirões'
  ]
};

export const FACTIONS_PRESETS = [
  {
    id: 'guarda_ferrovia',
    name: 'Guarda da Ferrovia',
    stage: 'cauteloso',
    territory: 'Pátio ferroviário, viadutos e trechos da rodovia principal',
    motto: 'Ordem na linha, passagem só com pedágio.',
    hook: 'Controlam um posto de combustível estratégico e trocam proteção por peças mecânicas ou combustível.'
  },
  {
    id: 'coletivo_estufa',
    name: 'Coletivo da Estufa',
    stage: 'neutro',
    territory: 'Antigo campus agrícola e galpões murados na periferia',
    motto: 'Quem planta junto, sobrevive junto.',
    hook: 'Produzem alimentos e remédios fitoterápicos, mas sofrem ataques noturnos de saqueadores e precisam de escolta.'
  },
  {
    id: 'corvos_asfalto',
    name: 'Corvos do Asfalto',
    stage: 'hostil',
    territory: 'Estradas secundárias, postos abandonados e áreas industriais',
    motto: 'O que não está trancado pertence a quem chega primeiro.',
    hook: 'Bando motorizado que monta bloqueios falsos e rastreia fumaça de assentamentos desprotegidos.'
  },
  {
    id: 'sinal_torre',
    name: 'Rede do Sinal (Operadores)',
    stage: 'desconfiado',
    territory: 'Torres de rádio em morros e abrigos subterrâneos',
    motto: 'Informação salva mais vidas que munição.',
    hook: 'Mantêm transmissões codificadas sobre clima, hordas e rotas seguras — cobram favores e baterias em troca.'
  }
];

export const PREGEN_SURVIVORS = [
  {
    id: 'pregen_dra_clara',
    name: 'Dra. Clara Mendes',
    concept: 'Cirurgiã de plantão que transformou uma ambulância em clínica móvel.',
    archetype: 'medico',
    attributes: { fisico: 'd6', destreza: 'd6', acuidade: 'd8', intelecto: 'd10', espirito: 'd6' },
    skills: { medicina: 'd8', primeiros_socorros: 'd6', biologia: 'd6', resiliencia: 'd6', percepcao: 'd6', conducao: 'd6' },
    traits: ['maos_firmes', 'economico', 'sono_pesado'],
    notes: 'Carrega prontuários de sobreviventes e nunca abandona um ferido sem tentar estabilizar.',
    items: ['kit_medico', 'faca', 'lanterna', 'agua_potavel', 'racao_comida']
  },
  {
    id: 'pregen_marcos',
    name: 'Marcos "Marreta" Silva',
    concept: 'Ex-operário de demolição acostumado a abrir passagem na força bruta.',
    archetype: 'operario',
    attributes: { fisico: 'd10', destreza: 'd6', acuidade: 'd6', intelecto: 'd4', espirito: 'd8' },
    skills: { contundentes: 'd8', atletismo: 'd6', vigor: 'd6', lancas_hastes: 'd6', intimidacao: 'd6' },
    traits: ['pele_dura', 'pavio_curto', 'desorganizado'],
    notes: 'Prefere resolver portas trancadas com pé-de-cabra e segura a linha de frente para o grupo recuar.',
    items: ['pe_cabra', 'marreta', 'protecao_leve', 'corda_gancho', 'agua_potavel']
  },
  {
    id: 'pregen_rafaela',
    name: 'Rafaela Duarte',
    concept: 'Sobrevivencialista metódica que já tinha rotas de fuga mapeadas antes do colapso.',
    archetype: 'sobrevivencialista',
    attributes: { fisico: 'd6', destreza: 'd8', acuidade: 'd10', intelecto: 'd6', espirito: 'd4' },
    skills: { sobrevivencia: 'd8', armadilhas: 'd6', carpintaria: 'd6', vigor: 'd6', arquearia: 'd6', furtividade: 'd6' },
    traits: ['senso_direcao', 'olhos_penumbra', 'antissocial'],
    notes: 'Sempre confere duas saídas antes de entrar em qualquer prédio e mantém estoque seco de emergência.',
    items: ['arco_composto', 'aljava', 'faca', 'kit_acampamento', 'mochila_tatica']
  },
  {
    id: 'pregen_tiago',
    name: 'Tiago & "Faro"',
    concept: 'Adestrador de cães de resgate que sobreviveu ao lado de seu pastor-alemão.',
    archetype: 'adestrador',
    attributes: { fisico: 'd8', destreza: 'd6', acuidade: 'd6', intelecto: 'd6', espirito: 'd10' },
    skills: { lidar_animais: 'd8', sobrevivencia: 'd6', percepcao: 'd6', atletismo: 'd6', armas_curtas: 'd6' },
    traits: ['sono_leve', 'voz_firme', 'claustrofobico'],
    notes: 'Companheiro Fiel: Faro (cão de rastreio — 10 PV, Guarda 8, Desl. 9m). Alerta emboscadas antes do som.',
    items: ['revolver', 'municao_leve', 'lanterna', 'faca', 'racao_comida']
  },
  {
    id: 'pregen_diego',
    name: 'Diego "Volante" Rocha',
    concept: 'Motorista de entregas que conhece cada atalho, viaduto e estrada de terra da região.',
    archetype: 'piloto',
    attributes: { fisico: 'd6', destreza: 'd10', acuidade: 'd8', intelecto: 'd6', espirito: 'd4' },
    skills: { conducao: 'd8', mecanica: 'd6', nautica: 'd6', reflexos: 'd6', armas_curtas: 'd6' },
    traits: ['volante_seguro', 'maos_rapidas', 'fumante_ansioso'],
    notes: 'Mantém sempre ferramentas básicas no porta-luvas e sabe improvisar ligações diretas.',
    items: ['pistola', 'municao_leve', 'caixa_ferramentas', 'protecao_leve', 'galao_combustivel']
  },
  {
    id: 'pregen_helena',
    name: 'Helena Vasconcelos',
    concept: 'Vigia de torre florestal com olhar treinado para fumaça, rastros e emboscadas.',
    archetype: 'vigia',
    attributes: { fisico: 'd4', destreza: 'd8', acuidade: 'd10', intelecto: 'd6', espirito: 'd6' },
    skills: { percepcao: 'd8', sobrevivencia: 'd6', cartografia: 'd6', armas_longas: 'd6', furtividade: 'd6' },
    traits: ['olho_aguia', 'sombra_silenciosa', 'saude_fragil'],
    notes: 'Prefere posições elevadas, evita trocas de tiro próximas e registra movimentos de facções num caderno.',
    items: ['carabina_caca', 'municao_pesada', 'binoculo', 'faca', 'radio']
  }
];

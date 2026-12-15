// Mapa nome do deputado -> partido ATUAL (13ª legislatura ALERJ, 2023-2027).
// Fonte base: Wikipédia "Lista de deputados estaduais do RJ da 13.ª legislatura".
// Para autores de legislaturas passadas (fora da 13ª), usa-se o último partido conhecido.
// Chave = nome normalizado (sem acento, minúsculo, espaços colapsados).

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Deputados da 13ª legislatura (2023-2027) — nome parlamentar : partido atual
const LEG13 = {
  // PL
  'Marcelo Dino': 'PL', 'Douglas Ruas': 'PL', 'Delaroli': 'PL', 'Thiago Gagliasso': 'PL',
  'Giselle Monteiro': 'PL', 'Jair Bittencourt': 'PL', 'Filippe Poubel': 'PL', 'Valdecy da Saúde': 'PL',
  'Samuel Malafaia': 'PL', 'Índia Armelau': 'PL', 'Renato Miranda': 'PL', 'Alexandre Knoploch': 'PL',
  'Rodrigo Amorim': 'PL', 'Dr. Pedro Ricardo': 'PL', 'Chico Machado': 'PL', 'Jorge Felippe Neto': 'PL',
  'Fred Pacheco': 'PL', 'Alan Lopes': 'PL', 'Márcio Gualberto': 'PL', 'Delegado Carlos Augusto': 'PL',
  'Renan Jordy': 'PL', 'Bruno Boaretto': 'PL', 'Ricardo da Karol': 'PL', 'Anderson Moraes': 'PL',
  'Gil Vianna': 'PL', 'Alana Passos': 'PL', 'Coronel Salema': 'PL',
  // PSD
  'Vinícius Cozzolino': 'PSD', 'André Corrêa': 'PSD', 'Lucinha': 'PSD', 'Célia Jordão': 'PSD',
  'Claudio Caiado': 'PSD', 'Luiz Paulo': 'PSD', 'Munir Neto': 'PSD', 'Carla Machado': 'PSD',
  'Sérgio Fernandes': 'PSD', 'Átila Nunes': 'PSD', 'Átila Nunes Filho': 'PSD',
  // PSOL
  'Renata Souza': 'PSOL', 'Flávio Serafini': 'PSOL', 'Dani Monteiro': 'PSOL', 'Professor Josemar': 'PSOL',
  'Yuri Moura': 'PSOL', 'Eliomar Coelho': 'PSOL',
  // PT
  'Elika Takimoto': 'PT', 'Renato Machado': 'PT', 'Verônica Lima': 'PT', 'Zeidan': 'PT',
  'Marina do MST': 'PT', 'Waldeck Carneiro': 'PT', 'André Ceciliano': 'PT', 'Andrezinho Ceciliano': 'PT',
  'Reimont': 'PT', 'Carlos Minc': 'PSB', 'Jari Oliveira': 'PSB',
  // UNIÃO
  'Fábio Silva': 'UNIÃO', 'Bruno Dauaire': 'UNIÃO', 'Brazão': 'UNIÃO', 'Rafael Nobre': 'UNIÃO',
  'Rafael Picciani': 'UNIÃO',
  // PP
  'Gustavo Tutuca': 'PP', 'Dionisio Lins': 'PP', 'Carlinhos BNH': 'PP', 'Felipinho Ravis': 'PP',
  'Elton Cristo': 'PP',
  // Solidariedade
  'Giovani Ratinho': 'Solidariedade', 'Sarah Poncio': 'Solidariedade', 'Arthur Monteiro': 'Solidariedade',
  'Chiquinho da Mangueira': 'Solidariedade',
  // Republicanos
  'Danniel Librelon': 'Republicanos', 'Tia Ju': 'Republicanos', 'Carlos Macedo': 'Republicanos',
  'Luiz Claudio Ribeiro': 'Republicanos',
  // PDT
  'Martha Rocha': 'PDT', 'Vitor Júnior': 'PDT',
  // MDB
  'Rosenverg Reis': 'MDB', 'TH Joias': 'MDB', 'Márcio Canella': 'MDB',
  // PCdoB
  'Dani Balbi': 'PCdoB', 'Lilian Behring': 'PCdoB',
  // Outros titulares 13ª
  'Franciane Motta': 'PODE', 'Val Ceasa': 'PRD', 'Julio Rocha': 'Agir', 'Filipe Soares': 'PSDB',
  'Thiago Rangel': 'Avante',
  // Suplentes 13ª em exercício
  'Bruno Boaretto': 'PL', 'Ricardo da Karol': 'PL', 'Chiquinho da Mangueira': 'Solidariedade',
  'Wellington José': 'PODE', 'Daniel Martins': 'UNIÃO', 'Marcos Muller': 'PMB',
  // Atuais fora do match automático (confirmados)
  'Rodrigo Bacellar': 'UNIÃO', 'Enfermeira Rejane': 'PCdoB', 'Douglas Gomes': 'PL',
  // Ex-deputados notórios (último partido conhecido)
  'Renan Ferreirinha': 'PSD', 'Mônica Francisco': 'PSOL', 'Comte Bittencourt': 'Cidadania',
  'Gilberto Palmares': 'PT', 'Marcelo Cabeleireiro': 'DC',
};

// Aliases: variações de nome nos dados da ALERJ -> nome canônico acima
const ALIAS = {
  'marina do mst': 'Marina do MST',
  'india armelau': 'Índia Armelau',
  'celia jordao': 'Célia Jordão',
  'vinicius cozzolino': 'Vinícius Cozzolino',
  'valdecy da saude': 'Valdecy da Saúde',
  'pedro ricardo': 'Dr. Pedro Ricardo',
  'vitor junior': 'Vitor Júnior',
  'atila nunes': 'Átila Nunes',
  'marcio canella': 'Márcio Canella',
  'andre ceciliano': 'André Ceciliano',
  'andre l. ceciliano': 'André Ceciliano',
  'andrezinho ceciliano': 'Andrezinho Ceciliano',
  'guilherme delaroli': 'Delaroli',
  'bruno alves boaretto': 'Bruno Boaretto',
  'prof josemar': 'Professor Josemar',
  'prof. josemar': 'Professor Josemar',
  'zeidan lula': 'Zeidan',
  'yuri': 'Yuri Moura',
  'marcelo do seu dino': 'Marcelo Dino',
};

const MAP = {};
for (const [nome, p] of Object.entries(LEG13)) MAP[norm(nome)] = p;

export function partidoDe(nome) {
  const k = norm(nome);
  if (k === 'poder executivo') return 'Executivo';
  if (k === 'tribunal de contas do estado') return 'TCE';
  if (MAP[k]) return MAP[k];
  if (ALIAS[k] && MAP[norm(ALIAS[k])]) return MAP[norm(ALIAS[k])];
  return '';
}
export { norm as normNome };

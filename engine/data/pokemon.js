/**
 * 精灵注册表（651 条）——翻译自 play 包 Ba（基础表）/ ra（明星覆盖表）/ ia（补充表），
 * 数据逐字照抄；构建函数（calcArchetype/sizeFactor/buildEntry/getPokemon/buildPlayer）逻辑逐行等价。
 * 表项格式: [dex, name, types[], pos, spd, sht, ins, pas, def, blk, reb, hnd]
 */
import { calcOVR } from "./positions.js";
import { SPECIAL_MOVES } from "./specials-data.js";
import { HOENN_BASE, HOENN_HW } from "./hoenn.js";
import { SINNOH_BASE, SINNOH_HW } from "./sinnoh.js";
import { UNOVA_BASE, UNOVA_HW } from "./unova.js";

/* 明星覆盖表（ra）：同名 dex 以本表为准 */
const STAR_ROSTER = [
    [150, "Mewtwo", ["Psychic"], "SF", 92, 96, 95, 88, 90, 86, 84, 86],
    [249, "Lugia", ["Psychic", "Flying"], "C", 88, 75, 84, 87, 89, 99, 92, 84],
    [250, "Ho-Oh", ["Fire", "Flying"], "C", 77, 81, 97, 88, 82, 93, 89, 80],
    [25, "Pikachu", ["Electric"], "PG", 94, 72, 62, 72, 66, 36, 42, 86],
    [65, "Alakazam", ["Psychic"], "PG", 86, 96, 55, 95, 60, 50, 50, 85],
    [94, "Gengar", ["Ghost", "Poison"], "SF", 86, 84, 80, 72, 88, 70, 62, 86],
    [6, "Charizard", ["Fire", "Flying"], "SF", 90, 90, 96, 72, 82, 80, 80, 80],
    [448, "Lucario", ["Fighting", "Steel"], "SG", 84, 86, 82, 78, 82, 58, 60, 84],
    [445, "Garchomp", ["Dragon", "Ground"], "PF", 92, 66, 96, 60, 84, 84, 82, 70],
    [149, "Dragonite", ["Dragon", "Flying"], "C", 74, 70, 92, 72, 76, 88, 92, 66],
    [384, "Rayquaza", ["Dragon", "Flying"], "PF", 84, 86, 96, 66, 82, 88, 90, 70],
    [151, "Mew", ["Psychic"], "PG", 92, 92, 80, 90, 78, 70, 68, 92],
    [257, "Blaziken", ["Fire", "Fighting"], "SF", 88, 76, 95, 68, 78, 74, 70, 80],
    [248, "Tyranitar", ["Rock", "Dark"], "C", 60, 58, 94, 56, 82, 92, 92, 58],
    [143, "Snorlax", ["Normal"], "C", 38, 56, 90, 68, 70, 94, 98, 48],
    [9, "Blastoise", ["Water"], "PF", 62, 92, 88, 72, 80, 88, 90, 64],
    [131, "Lapras", ["Water", "Ice"], "C", 52, 70, 78, 86, 68, 86, 90, 58],
    [376, "Metagross", ["Steel", "Psychic"], "C", 58, 64, 90, 70, 84, 94, 90, 60],
    [145, "Zapdos", ["Electric", "Flying"], "SF", 94, 84, 96, 68, 84, 82, 76, 74],
    [392, "Infernape", ["Fire", "Fighting"], "SG", 92, 82, 88, 72, 74, 55, 58, 86],
    [461, "Weavile", ["Dark", "Ice"], "PG", 94, 72, 78, 72, 92, 50, 52, 88],
    [196, "Espeon", ["Psychic"], "SG", 85, 93, 62, 86, 66, 48, 52, 84],
    [197, "Umbreon", ["Dark"], "SF", 78, 72, 66, 74, 93, 72, 70, 76],
    [282, "Gardevoir", ["Psychic", "Fairy"], "PG", 74, 90, 66, 88, 70, 72, 66, 78],
    [212, "Scizor", ["Bug", "Steel"], "SF", 82, 78, 86, 66, 94, 80, 74, 76],
    [130, "Gyarados", ["Water", "Flying"], "C", 70, 54, 92, 52, 76, 90, 92, 60],
    [68, "Machamp", ["Fighting"], "PF", 66, 52, 93, 60, 80, 82, 90, 62],
    [59, "Arcanine", ["Fire"], "SF", 94, 72, 88, 66, 76, 64, 68, 78],
    [466, "Electivire", ["Electric"], "PF", 72, 62, 92, 58, 78, 84, 86, 66],
    [26, "Raichu", ["Electric"], "PG", 92, 82, 74, 80, 74, 46, 50, 88],
    [135, "Jolteon", ["Electric"], "PG", 97, 80, 68, 78, 76, 42, 48, 90],
    [76, "Golem", ["Rock", "Ground"], "PF", 45, 48, 88, 50, 72, 88, 86, 50],
    [3, "Venusaur", ["Grass", "Poison"], "C", 52, 66, 89, 74, 74, 90, 93, 56],
    [106, "Hitmonlee", ["Fighting"], "SF", 84, 68, 90, 56, 78, 72, 60, 70],
    [107, "Hitmonchan", ["Fighting"], "SG", 82, 74, 72, 60, 88, 60, 58, 78],
    [122, "Mr. Mime", ["Psychic", "Fairy"], "PF", 64, 66, 60, 78, 90, 86, 70, 70],
    [133, "Eevee", ["Normal"], "PG", 76, 64, 56, 68, 58, 36, 42, 70],
    [7, "Squirtle", ["Water"], "PG", 66, 70, 52, 64, 60, 40, 46, 66],
    [54, "Psyduck", ["Water"], "PG", 60, 64, 52, 62, 50, 40, 46, 60],
    [79, "Slowpoke", ["Water", "Psychic"], "PF", 30, 72, 56, 70, 54, 62, 64, 58],
    [129, "Magikarp", ["Water"], "PG", 40, 30, 30, 30, 30, 25, 30, 35],
    [142, "Aerodactyl", ["Rock", "Flying"], "SG", 95, 70, 86, 64, 80, 62, 60, 80],
    [112, "Rhydon", ["Ground", "Rock"], "PF", 50, 48, 90, 46, 74, 88, 90, 52],
    [464, "Rhyperior", ["Ground", "Rock"], "C", 46, 52, 94, 46, 76, 90, 94, 50],
    [141, "Kabutops", ["Rock", "Water"], "SF", 82, 72, 84, 62, 84, 64, 62, 76],
    [139, "Omastar", ["Rock", "Water"], "PF", 48, 76, 72, 70, 74, 84, 84, 56],
    [185, "Sudowoodo", ["Rock"], "PF", 50, 54, 78, 54, 78, 76, 76, 54],
    [121, "Starmie", ["Water", "Psychic"], "PG", 92, 84, 62, 84, 70, 50, 50, 86],
    [134, "Vaporeon", ["Water"], "SF", 68, 76, 82, 74, 78, 82, 88, 62],
    [260, "Swampert", ["Water", "Ground"], "PF", 66, 60, 92, 60, 78, 84, 88, 62],
    [160, "Feraligatr", ["Water"], "SF", 76, 70, 90, 58, 84, 74, 80, 70],
    [230, "Kingdra", ["Water", "Dragon"], "SG", 82, 90, 72, 74, 72, 62, 62, 80],
    [350, "Milotic", ["Water"], "PF", 66, 72, 84, 84, 78, 86, 88, 62],
    [91, "Cloyster", ["Water", "Ice"], "C", 52, 58, 78, 52, 88, 94, 84, 50],
    [62, "Poliwrath", ["Water", "Fighting"], "PF", 64, 64, 88, 60, 82, 78, 82, 62],
    [181, "Ampharos", ["Electric"], "PF", 58, 80, 82, 70, 66, 78, 80, 60],
    [405, "Luxray", ["Electric"], "SF", 84, 74, 86, 62, 86, 66, 66, 76],
    [462, "Magnezone", ["Electric", "Steel"], "PF", 50, 70, 86, 60, 76, 90, 86, 48],
    [243, "Raikou", ["Electric"], "SG", 94, 86, 82, 72, 80, 60, 58, 86],
    [310, "Manectric", ["Electric"], "PG", 90, 76, 70, 70, 70, 44, 48, 84],
    [254, "Sceptile", ["Grass"], "PG", 95, 82, 76, 80, 74, 48, 52, 88],
    [45, "Vileplume", ["Grass", "Poison"], "PF", 46, 64, 76, 72, 70, 82, 82, 54],
    [71, "Victreebel", ["Grass", "Poison"], "SF", 70, 70, 82, 64, 82, 74, 70, 66],
    [154, "Meganium", ["Grass"], "C", 52, 60, 80, 80, 72, 84, 88, 58],
    [465, "Tangrowth", ["Grass"], "C", 48, 68, 90, 58, 76, 86, 92, 50],
    [470, "Leafeon", ["Grass"], "PG", 92, 80, 78, 80, 82, 50, 52, 84],
    [110, "Weezing", ["Poison"], "C", 40, 52, 70, 60, 78, 90, 86, 48],
    [89, "Muk", ["Poison"], "C", 36, 50, 84, 52, 76, 88, 94, 46],
    [34, "Nidoking", ["Poison", "Ground"], "PF", 76, 72, 90, 66, 80, 78, 80, 68],
    [31, "Nidoqueen", ["Poison", "Ground"], "PF", 68, 66, 86, 70, 82, 82, 86, 64],
    [169, "Crobat", ["Poison", "Flying"], "PG", 98, 76, 70, 78, 84, 48, 50, 88],
    [454, "Toxicroak", ["Poison", "Fighting"], "SF", 80, 70, 86, 62, 88, 70, 66, 74],
    [24, "Arbok", ["Poison"], "SF", 82, 66, 80, 58, 86, 68, 62, 72],
    [97, "Hypno", ["Psychic"], "PF", 56, 72, 70, 82, 80, 80, 78, 62],
    [475, "Gallade", ["Psychic", "Fighting"], "SF", 82, 72, 90, 68, 88, 70, 68, 74],
    [437, "Bronzong", ["Steel", "Psychic"], "C", 36, 58, 72, 60, 86, 92, 86, 46],
    [381, "Latios", ["Dragon", "Psychic"], "SF", 94, 92, 90, 82, 88, 76, 74, 86],
    [380, "Latias", ["Dragon", "Psychic"], "SF", 92, 86, 84, 90, 92, 78, 76, 82],
    [124, "Jynx", ["Ice", "Psychic"], "PG", 70, 84, 56, 86, 64, 56, 54, 80],
    [126, "Magmar", ["Fire"], "SF", 78, 80, 82, 66, 72, 66, 62, 74],
    [78, "Rapidash", ["Fire"], "PG", 96, 72, 74, 72, 70, 44, 48, 86],
    [38, "Ninetales", ["Fire"], "PG", 86, 86, 62, 86, 72, 52, 54, 84],
    [157, "Typhlosion", ["Fire"], "SF", 80, 86, 86, 64, 72, 66, 66, 76],
    [136, "Flareon", ["Fire"], "PF", 66, 64, 90, 58, 74, 74, 80, 62],
    [146, "Moltres", ["Fire", "Flying"], "SF", 89, 90, 97, 68, 82, 80, 74, 74],
    [229, "Houndoom", ["Dark", "Fire"], "SG", 88, 82, 78, 66, 84, 58, 58, 82],
    [637, "Volcarona", ["Bug", "Fire"], "SF", 78, 88, 72, 72, 72, 72, 66, 74],
    [105, "Marowak", ["Ground"], "SG", 70, 82, 74, 64, 80, 62, 64, 72],
    [530, "Excadrill", ["Ground", "Steel"], "SF", 84, 66, 92, 58, 80, 70, 70, 76],
    [383, "Groudon", ["Ground"], "PF", 74, 70, 96, 60, 84, 94, 96, 62],
    [382, "Kyogre", ["Water"], "C", 68, 88, 88, 70, 76, 93, 96, 60],
    [553, "Krookodile", ["Ground", "Dark"], "C", 80, 72, 88, 64, 84, 72, 78, 74],
    [473, "Mamoswine", ["Ice", "Ground"], "C", 52, 48, 90, 46, 74, 86, 92, 50],
    [144, "Articuno", ["Ice", "Flying"], "SF", 80, 89, 80, 74, 92, 94, 75, 72],
    [87, "Dewgong", ["Water", "Ice"], "C", 56, 62, 74, 70, 74, 82, 86, 54],
    [534, "Conkeldurr", ["Fighting"], "PF", 50, 48, 94, 56, 80, 82, 88, 56],
    [609, "Chandelure", ["Ghost", "Fire"], "SF", 66, 92, 76, 70, 64, 70, 62, 70],
    [373, "Salamence", ["Dragon", "Flying"], "PF", 86, 72, 94, 62, 80, 82, 84, 68],
    [612, "Haxorus", ["Dragon"], "SF", 84, 70, 96, 60, 82, 72, 72, 70],
    [635, "Hydreigon", ["Dark", "Dragon"], "SF", 84, 86, 88, 70, 80, 74, 72, 76],
    [128, "Tauros", ["Normal"], "SF", 92, 62, 88, 54, 78, 66, 62, 72],
    [115, "Kangaskhan", ["Normal"], "PF", 70, 64, 86, 72, 80, 76, 84, 70],
    [242, "Blissey", ["Normal"], "C", 42, 60, 60, 90, 50, 70, 99, 52],
    [468, "Togekiss", ["Fairy", "Flying"], "PG", 80, 84, 62, 92, 64, 62, 62, 80],
    [571, "Zoroark", ["Dark"], "PG", 90, 82, 74, 78, 80, 46, 50, 88],
    [123, "Scyther", ["Bug", "Flying"], "SG", 92, 74, 80, 62, 90, 58, 56, 82],
    [214, "Heracross", ["Bug", "Fighting"], "PF", 74, 56, 92, 54, 82, 80, 84, 62],
    [127, "Pinsir", ["Bug"], "PF", 70, 52, 86, 50, 84, 76, 78, 58],
    [303, "Mawile", ["Steel", "Fairy"], "PG", 72, 78, 66, 78, 84, 46, 48, 80],
    [628, "Braviary", ["Normal", "Flying"], "PF", 78, 62, 90, 60, 82, 80, 84, 64],
    [697, "Tyrantrum", ["Rock", "Dragon"], "C", 66, 54, 95, 54, 82, 88, 90, 58],
    [959, "Tinkaton", ["Fairy", "Steel"], "SG", 80, 82, 84, 70, 90, 66, 60, 78],
    [17, "Pidgeotto", ["Normal", "Flying"], "SF", 66, 60, 65, 56, 67, 52, 58, 61],
    [162, "Furret", ["Normal"], "SF", 77, 60, 75, 58, 72, 63, 68, 66],
    [11, "Metapod", ["Bug"], "C", 40, 50, 52, 48, 62, 56, 58, 48],
    [14, "Kakuna", ["Bug", "Poison"], "C", 44, 50, 54, 48, 64, 58, 58, 50],
    [55, "Golduck", ["Water"], "SG", 80, 82, 70, 72, 74, 55, 60, 78],
    [80, "Slowbro", ["Water", "Psychic"], "PF", 38, 84, 74, 80, 64, 78, 80, 62],
    [8, "Wartortle", ["Water"], "PG", 74, 78, 60, 72, 68, 46, 52, 74],
    [208, "Steelix", ["Steel", "Ground"], "C", 50, 44, 90, 48, 82, 98, 92, 50],
  ];

/* 补充表（ia）：不在进化体系中的特殊精灵 */
const MYTHICAL_ROSTER = [
    [658, "Greninja", ["Water", "Dark"], "SG", 94, 88, 78, 80, 82, 55, 58, 88],
    [887, "Dragapult", ["Dragon", "Ghost"], "SG", 98, 90, 80, 76, 80, 60, 56, 86],
    [807, "Zeraora", ["Electric"], "SG", 98, 76, 86, 70, 80, 50, 55, 87],
    [815, "Cinderace", ["Fire"], "SG", 93, 86, 84, 74, 72, 52, 56, 89],
    [701, "Hawlucha", ["Fighting", "Flying"], "SG", 90, 70, 90, 66, 76, 60, 58, 82],
    [745, "Lycanroc", ["Rock"], "SG", 92, 82, 82, 66, 78, 54, 56, 84],
    [730, "Primarina", ["Water", "Fairy"], "SG", 72, 88, 70, 86, 70, 70, 66, 78],
    [724, "Decidueye", ["Grass", "Ghost"], "SG", 80, 92, 70, 72, 80, 56, 58, 80],
    [812, "Rillaboom", ["Grass"], "PF", 66, 62, 92, 66, 80, 80, 84, 62],
    [778, "Mimikyu", ["Ghost", "Fairy"], "PG", 84, 82, 70, 84, 90, 52, 52, 86],
    [681, "Aegislash", ["Steel", "Ghost"], "PF", 58, 76, 82, 66, 92, 88, 76, 66],
    [706, "Goodra", ["Dragon"], "C", 52, 66, 84, 72, 80, 90, 90, 56],
    [700, "Sylveon", ["Fairy"], "SF", 70, 86, 66, 84, 72, 70, 68, 76],
  ];;

/* 基础表（Ba） */
const BASE_ROSTER = [
  [1, "Bulbasaur", ["Grass", "Poison"], "SG", 52, 63, 58, 59, 61, 48, 49, 56],
  [2, "Ivysaur", ["Grass", "Poison"], "SG", 60, 69, 65, 65, 67, 58, 58, 63],
  [4, "Charmander", ["Fire"], "PG", 63, 63, 58, 57, 63, 43, 47, 60],
  [5, "Charmeleon", ["Fire"], "SG", 71, 70, 66, 64, 69, 55, 57, 67],
  [10, "Caterpie", ["Bug"], "PG", 52, 49, 50, 43, 56, 34, 46, 48],
  [12, "Butterfree", ["Bug", "Flying"], "SG", 66, 73, 59, 67, 64, 54, 55, 67],
  [13, "Weedle", ["Bug", "Poison"], "PG", 55, 49, 51, 44, 57, 32, 44, 50],
  [15, "Beedrill", ["Bug", "Poison"], "SG", 69, 59, 76, 62, 67, 51, 60, 64],
  [16, "Pidgey", ["Normal", "Flying"], "PG", 58, 54, 55, 49, 60, 38, 46, 54],
  [18, "Pidgeot", ["Normal", "Flying"], "SF", 83, 68, 75, 65, 77, 66, 69, 72],
  [19, "Rattata", ["Normal"], "PG", 67, 52, 58, 49, 63, 35, 44, 57],
  [20, "Raticate", ["Normal"], "PG", 81, 62, 71, 62, 73, 53, 58, 69],
  [21, "Spearow", ["Normal", "Flying"], "PG", 66, 54, 60, 49, 62, 34, 47, 57],
  [22, "Fearow", ["Normal", "Flying"], "SF", 83, 65, 76, 62, 75, 58, 63, 70],
  [23, "Ekans", ["Poison"], "PF", 57, 56, 64, 54, 62, 54, 47, 56],
  [27, "Sandshrew", ["Ground"], "SF", 49, 48, 68, 45, 69, 55, 58, 48],
  [28, "Sandslash", ["Ground"], "PF", 63, 58, 81, 56, 80, 72, 72, 59],
  [29, "Nidoran♀", ["Poison"], "SG", 50, 55, 57, 50, 60, 44, 53, 51],
  [30, "Nidorina", ["Poison"], "SF", 58, 61, 65, 56, 67, 55, 61, 58],
  [32, "Nidoran♂", ["Poison"], "SG", 55, 56, 60, 51, 60, 40, 50, 53],
  [33, "Nidorino", ["Poison"], "SG", 63, 61, 68, 57, 67, 52, 58, 60],
  [35, "Clefairy", ["Fairy"], "SG", 46, 61, 58, 57, 59, 49, 57, 53],
  [36, "Clefable", ["Fairy"], "PF", 60, 74, 72, 69, 69, 67, 72, 65],
  [37, "Vulpix", ["Fire"], "PG", 63, 60, 54, 59, 61, 44, 45, 60],
  [39, "Jigglypuff", ["Normal", "Fairy"], "SF", 38, 55, 62, 45, 51, 36, 69, 44],
  [40, "Wigglytuff", ["Normal", "Fairy"], "SF", 52, 70, 75, 58, 62, 53, 83, 57],
  [41, "Zubat", ["Poison", "Flying"], "SG", 57, 53, 56, 50, 59, 40, 46, 54],
  [42, "Golbat", ["Poison", "Flying"], "SF", 77, 66, 75, 65, 74, 65, 67, 69],
  [43, "Oddish", ["Grass", "Poison"], "SF", 43, 66, 58, 59, 60, 49, 50, 53],
  [44, "Gloom", ["Grass", "Poison"], "SG", 49, 70, 66, 63, 65, 58, 58, 58],
  [46, "Paras", ["Bug", "Grass"], "SF", 41, 56, 64, 52, 61, 45, 49, 48],
  [47, "Parasect", ["Bug", "Grass"], "PF", 43, 61, 77, 60, 68, 64, 63, 53],
  [48, "Venonat", ["Bug", "Poison"], "SF", 52, 55, 62, 53, 61, 50, 56, 53],
  [49, "Venomoth", ["Bug", "Poison"], "SG", 77, 74, 68, 68, 71, 61, 61, 72],
  [50, "Diglett", ["Ground"], "PG", 80, 57, 56, 55, 64, 31, 36, 65],
  [51, "Dugtrio", ["Ground"], "PG", 94, 63, 76, 64, 76, 48, 53, 76],
  [52, "Meowth", ["Normal"], "PG", 77, 58, 55, 54, 64, 37, 46, 64],
  [53, "Persian", ["Normal"], "PG", 91, 68, 68, 65, 75, 55, 60, 75],
  [56, "Mankey", ["Fighting"], "PG", 66, 55, 68, 53, 64, 39, 50, 59],
  [57, "Primeape", ["Fighting"], "SG", 80, 65, 81, 63, 75, 56, 64, 70],
  [58, "Growlithe", ["Fire"], "SG", 60, 66, 67, 57, 64, 45, 55, 60],
  [60, "Poliwag", ["Water"], "PG", 77, 58, 58, 54, 66, 41, 47, 64],
  [61, "Poliwhirl", ["Water"], "SG", 77, 61, 66, 57, 72, 55, 60, 66],
  [63, "Abra", ["Psychic"], "PG", 77, 79, 46, 66, 58, 35, 36, 71],
  [64, "Kadabra", ["Psychic"], "SG", 85, 85, 54, 72, 65, 46, 46, 78],
  [66, "Machop", ["Fighting"], "PF", 46, 53, 72, 48, 62, 47, 62, 48],
  [67, "Machoke", ["Fighting"], "PF", 52, 59, 82, 56, 69, 63, 71, 55],
  [69, "Bellsprout", ["Grass", "Poison"], "SG", 49, 65, 68, 51, 59, 39, 52, 52],
  [70, "Weepinbell", ["Grass", "Poison"], "SG", 57, 71, 76, 58, 66, 49, 61, 59],
  [72, "Tentacool", ["Water", "Poison"], "PG", 66, 60, 55, 67, 61, 49, 47, 65],
  [73, "Tentacruel", ["Water", "Poison"], "SF", 83, 72, 71, 77, 74, 70, 67, 77],
  [74, "Geodude", ["Rock", "Ground"], "SF", 38, 51, 68, 45, 69, 58, 57, 43],
  [75, "Graveler", ["Rock", "Ground"], "PF", 46, 56, 77, 51, 76, 71, 68, 50],
  [77, "Ponyta", ["Fire"], "SG", 77, 66, 73, 63, 71, 53, 56, 68],
  [81, "Magnemite", ["Electric", "Steel"], "SG", 52, 73, 50, 60, 63, 50, 44, 58],
  [82, "Magneton", ["Electric", "Steel"], "SG", 66, 83, 63, 69, 74, 67, 59, 68],
  [83, "Farfetch’d", ["Normal", "Flying"], "SG", 60, 62, 74, 58, 67, 51, 57, 60],
  [84, "Doduo", ["Normal", "Flying"], "SF", 69, 55, 72, 51, 67, 47, 51, 59],
  [85, "Dodrio", ["Normal", "Flying"], "SF", 88, 66, 85, 63, 79, 64, 66, 73],
  [86, "Seel", ["Water"], "SF", 52, 57, 59, 57, 61, 55, 59, 55],
  [88, "Grimer", ["Poison"], "PF", 41, 54, 73, 51, 60, 50, 65, 47],
  [90, "Shellder", ["Water"], "SG", 49, 57, 61, 47, 71, 56, 52, 50],
  [92, "Gastly", ["Ghost", "Poison"], "SG", 71, 77, 53, 60, 61, 41, 41, 66],
  [93, "Haunter", ["Ghost", "Poison"], "SG", 80, 83, 61, 67, 67, 52, 49, 73],
  [95, "Onix", ["Rock", "Ground"], "C", 66, 53, 59, 52, 85, 99, 65, 58],
  [96, "Drowzee", ["Psychic"], "SG", 50, 56, 60, 61, 59, 53, 55, 56],
  [98, "Krabby", ["Water"], "SF", 55, 51, 77, 45, 74, 53, 55, 51],
  [99, "Kingler", ["Water"], "PF", 69, 60, 91, 56, 85, 74, 70, 62],
  [100, "Voltorb", ["Electric"], "PG", 83, 63, 50, 60, 67, 45, 46, 69],
  [101, "Electrode", ["Electric"], "PG", 99, 74, 61, 73, 80, 62, 59, 87],
  [102, "Exeggcute", ["Grass", "Psychic"], "SG", 49, 62, 55, 53, 65, 55, 57, 53],
  [103, "Exeggutor", ["Grass", "Psychic"], "C", 57, 84, 83, 70, 73, 75, 78, 65],
  [104, "Cubone", ["Ground"], "SF", 46, 55, 58, 51, 68, 60, 56, 50],
  [108, "Lickitung", ["Normal"], "C", 43, 61, 66, 59, 64, 65, 70, 53],
  [109, "Koffing", ["Poison"], "SG", 46, 61, 63, 53, 69, 60, 54, 51],
  [111, "Rhyhorn", ["Ground", "Rock"], "PF", 41, 51, 75, 45, 69, 64, 73, 45],
  [113, "Chansey", ["Normal"], "PF", 55, 54, 62, 64, 49, 55, 99, 59],
  [114, "Tangela", ["Grass"], "SF", 60, 76, 63, 59, 76, 71, 65, 61],
  [116, "Horsea", ["Water"], "SG", 60, 66, 52, 52, 66, 47, 46, 57],
  [117, "Seadra", ["Water"], "SF", 74, 76, 66, 62, 77, 65, 60, 68],
  [118, "Goldeen", ["Water"], "PG", 62, 55, 64, 53, 67, 49, 53, 57],
  [119, "Seaking", ["Water"], "PF", 65, 65, 79, 64, 71, 62, 68, 64],
  [120, "Staryu", ["Water"], "PG", 74, 67, 55, 61, 67, 49, 46, 67],
  [125, "Electabuzz", ["Electric"], "PG", 85, 77, 73, 72, 74, 58, 61, 77],
  [132, "Ditto", ["Normal"], "SG", 53, 58, 57, 53, 61, 43, 50, 54],
  [137, "Porygon", ["Normal"], "SG", 49, 70, 64, 63, 65, 59, 60, 58],
  [138, "Omanyte", ["Rock", "Water"], "SG", 46, 71, 53, 59, 68, 61, 51, 55],
  [140, "Kabuto", ["Rock", "Water"], "SG", 57, 61, 68, 54, 73, 57, 53, 56],
  [147, "Dratini", ["Dragon"], "SF", 55, 59, 66, 54, 62, 53, 49, 55],
  [148, "Dragonair", ["Dragon"], "PF", 66, 67, 76, 63, 70, 72, 61, 64],
  [152, "Chikorita", ["Grass"], "SG", 52, 58, 58, 57, 64, 55, 51, 55],
  [153, "Bayleef", ["Grass"], "SF", 60, 64, 65, 63, 70, 65, 59, 62],
  [155, "Cyndaquil", ["Fire"], "PG", 63, 63, 58, 57, 63, 42, 47, 60],
  [156, "Quilava", ["Fire"], "SG", 71, 70, 65, 64, 69, 54, 57, 67],
  [158, "Totodile", ["Water"], "SG", 51, 56, 64, 52, 65, 50, 55, 52],
  [159, "Croconaw", ["Water"], "SF", 59, 62, 72, 59, 71, 63, 63, 59],
  [161, "Sentret", ["Normal"], "SF", 38, 52, 56, 48, 54, 40, 44, 45],
  [163, "Hoothoot", ["Normal", "Flying"], "SG", 55, 54, 52, 53, 56, 41, 51, 54],
  [164, "Noctowl", ["Normal", "Flying"], "SF", 66, 72, 66, 70, 65, 63, 69, 68],
  [165, "Ledyba", ["Bug", "Flying"], "PG", 57, 56, 47, 60, 56, 46, 43, 58],
  [166, "Ledian", ["Bug", "Flying"], "PG", 74, 63, 55, 71, 66, 60, 52, 70],
  [167, "Spinarak", ["Bug", "Poison"], "SF", 43, 54, 61, 49, 58, 40, 48, 48],
  [168, "Ariados", ["Bug", "Poison"], "PF", 49, 62, 77, 59, 67, 61, 65, 55],
  [170, "Chinchou", ["Water", "Electric"], "PG", 64, 62, 56, 58, 61, 44, 57, 61],
  [171, "Lanturn", ["Water", "Electric"], "PF", 64, 68, 70, 64, 66, 62, 78, 64],
  [172, "Pichu", ["Electric"], "PG", 60, 55, 51, 50, 56, 28, 36, 55],
  [173, "Cleffa", ["Fairy"], "SF", 35, 55, 48, 51, 50, 37, 46, 46],
  [174, "Igglybuff", ["Normal", "Fairy"], "SF", 35, 54, 54, 43, 48, 31, 58, 42],
  [175, "Togepi", ["Fairy"], "SF", 38, 54, 45, 53, 58, 50, 45, 47],
  [176, "Togetic", ["Fairy", "Flying"], "PG", 49, 68, 55, 69, 66, 66, 56, 60],
  [177, "Natu", ["Psychic", "Flying"], "PG", 66, 67, 56, 57, 64, 40, 47, 62],
  [178, "Xatu", ["Psychic", "Flying"], "SG", 80, 76, 71, 68, 74, 63, 61, 73],
  [179, "Mareep", ["Electric"], "SG", 46, 63, 55, 54, 57, 42, 51, 52],
  [180, "Flaaffy", ["Electric"], "SG", 52, 68, 63, 60, 62, 52, 59, 57],
  [182, "Bellossom", ["Grass"], "SG", 55, 72, 71, 70, 73, 68, 68, 63],
  [183, "Marill", ["Water", "Fairy"], "PG", 49, 48, 49, 49, 58, 46, 55, 50],
  [184, "Azumarill", ["Water", "Fairy"], "PF", 55, 62, 64, 62, 67, 65, 72, 59],
  [186, "Politoed", ["Water"], "SG", 66, 73, 73, 72, 71, 68, 71, 68],
  [187, "Hoppip", ["Grass", "Flying"], "PG", 55, 54, 51, 53, 58, 41, 43, 54],
  [188, "Skiploom", ["Grass", "Flying"], "PG", 71, 59, 57, 59, 66, 48, 52, 64],
  [189, "Jumpluff", ["Grass", "Flying"], "PG", 88, 64, 63, 70, 75, 62, 62, 76],
  [190, "Aipom", ["Normal"], "PG", 74, 58, 67, 57, 69, 50, 56, 64],
  [191, "Sunkern", ["Grass"], "SF", 43, 51, 48, 45, 53, 33, 40, 46],
  [192, "Sunflora", ["Grass"], "SF", 43, 76, 71, 67, 62, 56, 63, 58],
  [193, "Yanma", ["Bug", "Flying"], "SG", 80, 70, 67, 60, 69, 49, 58, 69],
  [194, "Wooper", ["Water", "Ground"], "SF", 35, 49, 57, 42, 55, 40, 52, 41],
  [195, "Quagsire", ["Water", "Ground"], "C", 46, 63, 78, 58, 69, 69, 76, 54],
  [198, "Murkrow", ["Dark", "Flying"], "SG", 78, 73, 72, 60, 69, 42, 57, 68],
  [199, "Slowking", ["Water", "Psychic"], "C", 43, 74, 76, 72, 67, 78, 74, 60],
  [200, "Misdreavus", ["Ghost"], "PG", 74, 72, 63, 69, 70, 56, 57, 71],
  [201, "Unown", ["Psychic"], "SG", 53, 66, 66, 56, 63, 44, 53, 56],
  [202, "Wobbuffet", ["Psychic"], "C", 45, 52, 67, 52, 59, 64, 97, 50],
  [203, "Girafarig", ["Normal", "Psychic"], "SF", 74, 74, 74, 65, 72, 61, 64, 69],
  [204, "Pineco", ["Bug"], "SF", 35, 52, 64, 46, 65, 58, 57, 43],
  [205, "Forretress", ["Bug", "Steel"], "C", 49, 62, 77, 57, 81, 84, 78, 54],
  [206, "Dunsparce", ["Normal"], "SF", 52, 63, 73, 59, 66, 65, 72, 56],
  [207, "Gligar", ["Ground", "Flying"], "SF", 74, 56, 70, 58, 79, 71, 67, 64],
  [209, "Snubbull", ["Fairy"], "SF", 43, 54, 71, 49, 61, 45, 58, 48],
  [210, "Granbull", ["Fairy"], "PF", 52, 62, 90, 57, 72, 64, 76, 55],
  [211, "Qwilfish", ["Water", "Poison"], "SG", 74, 63, 76, 59, 77, 59, 65, 65],
  [213, "Shuckle", ["Bug", "Rock"], "C", 29, 43, 41, 84, 86, 99, 57, 55],
  [215, "Sneasel", ["Dark", "Ice"], "PG", 91, 58, 77, 63, 76, 54, 59, 73],
  [216, "Teddiursa", ["Normal"], "SG", 49, 58, 71, 53, 63, 47, 58, 52],
  [217, "Ursaring", ["Normal"], "PF", 57, 67, 95, 63, 74, 69, 80, 61],
  [218, "Slugma", ["Fire"], "SF", 38, 64, 54, 52, 54, 41, 47, 48],
  [219, "Magcargo", ["Fire", "Rock"], "SF", 43, 71, 60, 64, 72, 76, 64, 56],
  [220, "Swinub", ["Ice", "Ground"], "SG", 55, 52, 58, 47, 60, 38, 50, 51],
  [221, "Piloswine", ["Ice", "Ground"], "PF", 55, 62, 83, 57, 72, 65, 78, 57],
  [222, "Corsola", ["Water", "Rock"], "SG", 46, 63, 62, 64, 68, 68, 62, 56],
  [223, "Remoraid", ["Water"], "SG", 63, 65, 63, 54, 62, 38, 47, 59],
  [224, "Octillery", ["Water"], "SF", 52, 77, 82, 66, 70, 62, 69, 61],
  [225, "Delibird", ["Ice", "Flying"], "SG", 69, 65, 61, 57, 65, 46, 50, 63],
  [226, "Mantine", ["Water", "Flying"], "C", 66, 70, 62, 79, 68, 78, 71, 71],
  [227, "Skarmory", ["Steel", "Flying"], "PF", 66, 57, 74, 59, 84, 88, 71, 61],
  [228, "Houndour", ["Dark", "Fire"], "PG", 63, 70, 62, 59, 61, 39, 49, 62],
  [231, "Phanpy", ["Ground"], "SF", 49, 55, 66, 50, 63, 50, 67, 51],
  [232, "Donphan", ["Ground"], "PF", 55, 62, 90, 57, 81, 77, 83, 57],
  [233, "Porygon2", ["Normal"], "SG", 60, 77, 73, 72, 73, 68, 71, 67],
  [234, "Stantler", ["Normal"], "SF", 74, 72, 79, 65, 73, 60, 67, 69],
  [235, "Smeargle", ["Normal"], "SF", 69, 50, 49, 51, 60, 45, 50, 59],
  [236, "Tyrogue", ["Fighting"], "SG", 46, 53, 52, 48, 55, 39, 44, 48],
  [237, "Hitmontop", ["Fighting"], "PF", 66, 55, 77, 67, 77, 75, 62, 64],
  [238, "Smoochum", ["Ice", "Psychic"], "PG", 63, 71, 50, 63, 56, 34, 44, 64],
  [239, "Elekid", ["Electric"], "PG", 80, 66, 63, 61, 67, 42, 50, 69],
  [240, "Magby", ["Fire"], "SG", 73, 67, 68, 61, 66, 43, 51, 66],
  [241, "Miltank", ["Normal"], "PF", 83, 58, 75, 61, 82, 75, 78, 69],
  [244, "Entei", ["Fire"], "C", 83, 75, 92, 69, 81, 77, 90, 74],
  [245, "Suicune", ["Water"], "C", 74, 74, 76, 76, 81, 91, 83, 74],
  [246, "Larvitar", ["Rock", "Ground"], "SG", 50, 57, 64, 53, 61, 46, 55, 52],
  [247, "Pupitar", ["Rock", "Ground"], "PF", 55, 64, 75, 60, 68, 61, 69, 58],
  [251, "Celebi", ["Psychic", "Grass"], "PG", 83, 78, 82, 76, 83, 73, 78, 77],
];

/* 身高体重表（sa）：{ dex: [米, 千克] } */
const HEIGHT_WEIGHT = {
  1: [0.7, 6.9],
  2: [1, 13],
  3: [2, 100],
  4: [0.6, 8.5],
  5: [1.1, 19],
  6: [1.7, 90.5],
  7: [0.5, 9],
  8: [1, 22.5],
  9: [1.6, 85.5],
  10: [0.3, 2.9],
  11: [0.7, 9.9],
  12: [1.1, 32],
  13: [0.3, 3.2],
  14: [0.6, 10],
  15: [1, 29.5],
  16: [0.3, 1.8],
  17: [1.1, 30],
  18: [1.5, 39.5],
  19: [0.3, 3.5],
  20: [0.7, 18.5],
  21: [0.3, 2],
  22: [1.2, 38],
  23: [2, 6.9],
  24: [3.5, 65],
  25: [0.4, 6],
  26: [0.8, 30],
  27: [0.6, 12],
  28: [1, 29.5],
  29: [0.4, 7],
  30: [0.8, 20],
  31: [1.3, 60],
  32: [0.5, 9],
  33: [0.9, 19.5],
  34: [1.4, 62],
  35: [0.6, 7.5],
  36: [1.3, 40],
  37: [0.6, 9.9],
  38: [1.1, 19.9],
  39: [0.5, 5.5],
  40: [1, 12],
  41: [0.8, 7.5],
  42: [1.6, 55],
  43: [0.5, 5.4],
  44: [0.8, 8.6],
  45: [1.2, 18.6],
  46: [0.3, 5.4],
  47: [1, 29.5],
  48: [1, 30],
  49: [1.5, 12.5],
  50: [0.2, 0.8],
  51: [0.7, 33.3],
  52: [0.4, 4.2],
  53: [1, 32],
  54: [0.8, 19.6],
  55: [1.7, 76.6],
  56: [0.5, 28],
  57: [1, 32],
  58: [0.7, 19],
  59: [1.9, 155],
  60: [0.6, 12.4],
  61: [1, 20],
  62: [1.3, 54],
  63: [0.9, 19.5],
  64: [1.3, 56.5],
  65: [1.5, 48],
  66: [0.8, 19.5],
  67: [1.5, 70.5],
  68: [1.6, 130],
  69: [0.7, 4],
  70: [1, 6.4],
  71: [1.7, 15.5],
  72: [0.9, 45.5],
  73: [1.6, 55],
  74: [0.4, 20],
  75: [1, 105],
  76: [1.4, 300],
  77: [1, 30],
  78: [1.7, 95],
  79: [1.2, 36],
  80: [1.6, 78.5],
  81: [0.3, 6],
  82: [1, 60],
  83: [0.8, 15],
  84: [1.4, 39.2],
  85: [1.8, 85.2],
  86: [1.1, 90],
  87: [1.7, 120],
  88: [0.9, 30],
  89: [1.2, 30],
  90: [0.3, 4],
  91: [1.5, 132.5],
  92: [1.3, 0.1],
  93: [1.6, 0.1],
  94: [1.5, 40.5],
  95: [8.8, 210],
  96: [1, 32.4],
  97: [1.6, 75.6],
  98: [0.4, 6.5],
  99: [1.3, 60],
  100: [0.5, 10.4],
  101: [1.2, 66.6],
  102: [0.4, 2.5],
  103: [2, 120],
  104: [0.4, 6.5],
  105: [1, 45],
  106: [1.5, 49.8],
  107: [1.4, 50.2],
  108: [1.2, 65.5],
  109: [0.6, 1],
  110: [1.2, 9.5],
  111: [1, 115],
  112: [1.9, 120],
  113: [1.1, 34.6],
  114: [1, 35],
  115: [2.2, 80],
  116: [0.4, 8],
  117: [1.2, 25],
  118: [0.6, 15],
  119: [1.3, 39],
  120: [0.8, 34.5],
  121: [1.1, 80],
  122: [1.3, 54.5],
  123: [1.5, 56],
  124: [1.4, 40.6],
  125: [1.1, 30],
  126: [1.3, 44.5],
  127: [1.5, 55],
  128: [1.4, 88.4],
  129: [0.9, 10],
  130: [6.5, 235],
  131: [2.5, 220],
  132: [0.3, 4],
  133: [0.3, 6.5],
  134: [1, 29],
  135: [0.8, 24.5],
  136: [0.9, 25],
  137: [0.8, 36.5],
  138: [0.4, 7.5],
  139: [1, 35],
  140: [0.5, 11.5],
  141: [1.3, 40.5],
  142: [1.8, 59],
  143: [2.1, 460],
  144: [1.7, 55.4],
  145: [1.6, 52.6],
  146: [2, 60],
  147: [1.8, 3.3],
  148: [4, 16.5],
  149: [2.2, 210],
  150: [2, 122],
  151: [0.4, 4],
  152: [0.9, 6.4],
  153: [1.2, 15.8],
  154: [1.8, 100.5],
  155: [0.5, 7.9],
  156: [0.9, 19],
  157: [1.7, 79.5],
  158: [0.6, 9.5],
  159: [1.1, 25],
  160: [2.3, 88.8],
  161: [0.8, 6],
  162: [1.8, 32.5],
  163: [0.7, 21.2],
  164: [1.6, 40.8],
  165: [1, 10.8],
  166: [1.4, 35.6],
  167: [0.5, 8.5],
  168: [1.1, 33.5],
  169: [1.8, 75],
  170: [0.5, 12],
  171: [1.2, 22.5],
  172: [0.3, 2],
  173: [0.3, 3],
  174: [0.3, 1],
  175: [0.3, 1.5],
  176: [0.6, 3.2],
  177: [0.2, 2],
  178: [1.5, 15],
  179: [0.6, 7.8],
  180: [0.8, 13.3],
  181: [1.4, 61.5],
  182: [0.4, 5.8],
  183: [0.4, 8.5],
  184: [0.8, 28.5],
  185: [1.2, 38],
  186: [1.1, 33.9],
  187: [0.4, 0.5],
  188: [0.6, 1],
  189: [0.8, 3],
  190: [0.8, 11.5],
  191: [0.3, 1.8],
  192: [0.8, 8.5],
  193: [1.2, 38],
  194: [0.4, 8.5],
  195: [1.4, 75],
  196: [0.9, 26.5],
  197: [1, 27],
  198: [0.5, 2.1],
  199: [2, 79.5],
  200: [0.7, 1],
  201: [0.5, 5],
  202: [1.3, 28.5],
  203: [1.5, 41.5],
  204: [0.6, 7.2],
  205: [1.2, 125.8],
  206: [1.5, 14],
  207: [1.1, 64.8],
  208: [9.2, 400],
  209: [0.6, 7.8],
  210: [1.4, 48.7],
  211: [0.5, 3.9],
  212: [1.8, 118],
  213: [0.6, 20.5],
  214: [1.5, 54],
  215: [0.9, 28],
  216: [0.6, 8.8],
  217: [1.8, 125.8],
  218: [0.7, 35],
  219: [0.8, 55],
  220: [0.4, 6.5],
  221: [1.1, 55.8],
  222: [0.6, 5],
  223: [0.6, 12],
  224: [0.9, 28.5],
  225: [0.9, 16],
  226: [2.1, 220],
  227: [1.7, 50.5],
  228: [0.6, 10.8],
  229: [1.4, 35],
  230: [1.8, 152],
  231: [0.5, 33.5],
  232: [1.1, 120],
  233: [0.6, 32.5],
  234: [1.4, 71.2],
  235: [1.2, 58],
  236: [0.7, 21],
  237: [1.4, 48],
  238: [0.4, 6],
  239: [0.6, 23.5],
  240: [0.7, 21.4],
  241: [1.2, 75.5],
  242: [1.5, 46.8],
  243: [1.9, 178],
  244: [2.1, 198],
  245: [2, 187],
  246: [0.6, 72],
  247: [1.2, 152],
  248: [2, 202],
  249: [5.2, 216],
  250: [3.8, 199],
  251: [0.6, 5],
  254: [1.7, 52.2],
  257: [1.9, 52],
  260: [1.5, 81.9],
  282: [1.6, 48.4],
  303: [0.6, 11.5],
  310: [1.5, 40.2],
  350: [6.2, 162],
  373: [1.5, 102.6],
  376: [1.6, 550],
  380: [1.4, 40],
  381: [2, 60],
  382: [4.5, 352],
  383: [3.5, 950],
  384: [7, 206.5],
  392: [1.2, 55],
  405: [1.4, 42],
  437: [1.3, 187],
  445: [1.9, 95],
  448: [1.2, 54],
  454: [1.3, 44.4],
  461: [1.1, 34],
  462: [1.2, 180],
  464: [2.4, 282.8],
  465: [2, 128.6],
  466: [1.8, 138.6],
  468: [1.5, 38],
  470: [1, 25.5],
  473: [2.5, 291],
  475: [1.6, 52],
  530: [0.7, 40.4],
  534: [1.4, 87],
  553: [1.5, 96.3],
  571: [1.6, 81.1],
  609: [1, 34.3],
  612: [1.8, 105.5],
  628: [1.5, 41],
  635: [1.8, 160],
  637: [1.6, 46],
  697: [2.5, 270],
  959: [0.7, 112.8]
};

/** 竞技风格判定（翻译自 oa，逐行等价）：按位置+八维返回风格名 */
export function calcArchetype(pos, stats, ovr) {
  const big = pos === "PF" || pos === "C";
  return ovr < 50
    ? "Developmental Project"
    : big && stats.blk >= 90
      ? "Rim Protector"
      : big && stats.sht >= 85
        ? "Stretch Big"
        : big && stats.pas >= 82
          ? pos === "PF"
            ? "Point Forward"
            : "Point Center"
          : big && stats.reb >= 90
            ? "Glass Cleaner"
            : big && stats.ins >= 90
              ? "Post Scorer"
              : stats.sht >= 90 && stats.ins >= 88
                ? "Three-Level Scorer"
                : stats.sht >= 88 && stats.def >= 80
                  ? "3-and-D Wing"
                  : stats.pas >= 88 && stats.hnd >= 84
                    ? "Floor General"
                    : stats.sht >= 90
                      ? "Sharpshooter"
                      : stats.def >= 90
                        ? "Lockdown Defender"
                        : stats.ins >= 88 && stats.spd >= 84
                          ? "Slasher"
                          : stats.spd >= 92
                            ? "Speedster"
                            : stats.ins >= 88
                              ? "Rim Runner"
                              : big
                                ? "Hustle Big"
                                : "Role Player";
}

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** 体型系数（翻译自 la，逐行等价）：按身高体重表与篮板/盖帽综合 */
export function sizeFactor(dex, stats) {
  const bigRaw = clamp01(((stats.blk + stats.reb) / 2 - 30) / 70);
  const hw = HEIGHT_WEIGHT[dex];
  const sizeRaw = hw
    ? 0.7 * clamp01(Math.log(hw[0] / 0.3) / Math.log(20)) + 0.3 * clamp01(Math.log(hw[1] / 2) / Math.log(200))
    : bigRaw;
  return 0.8 + (0.5 * (bigRaw + sizeRaw)) / 2;
}

/** 身高体重读取（翻译自 Ar，逐行等价） */
export function getMeasurements(dex) {
  const hw = HEIGHT_WEIGHT[dex];
  return { h: hw != null ? hw[0] : 0, w: hw != null ? hw[1] : 0 };
}

/**
 * S135 高段 OVR 压缩：80 以上按顺序递减，给高稀有度精灵留出升级空间。
 * 不用 84→80 / 85→77 的硬分段，避免高基础反而压得更低。
 */
function softCapOvr(ovr) {
  if (ovr <= 80) return ovr;
  if (ovr <= 84) return ovr - 4;
  if (ovr <= 89) return 81 + Math.round((ovr - 85) * 0.5);
  return 84 + Math.round((ovr - 90) * 0.25);
}

/** 等比缩放八维，使推荐位 OVR 落到目标值（保持属性形状） */
function compressStats(pos, stats, target) {
  const from = calcOVR(pos, stats);
  if (from <= target) return stats;
  const keys = Object.keys(stats);
  let lo = 0.4, hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const s = {};
    for (const k of keys) s[k] = Math.max(1, Math.round(stats[k] * mid));
    if (calcOVR(pos, s) <= target) lo = mid; else hi = mid;
  }
  const out = {};
  for (const k of keys) out[k] = Math.max(1, Math.round(stats[k] * lo));
  return out;
}

/** 单条表项 → 精灵档案（翻译自 ca，逐行等价） */
function buildEntry([dex, name, types, pos, spd, sht, ins, pas, def, blk, reb, hnd]) {
  const raw = { spd, sht, ins, pas, def, blk, reb, hnd };
  const target = softCapOvr(calcOVR(pos, raw));
  const stats = compressStats(pos, raw, target);
  const ovr = calcOVR(pos, stats);
  const [special, move] = SPECIAL_MOVES[types[0]];
  return {
    dex,
    name,
    types,
    pos,
    r: stats,
    ovr,
    size: sizeFactor(dex, stats),
    archetype: calcArchetype(pos, stats, ovr),
    special,
    move,
  };
}

/* 注册表组装（翻译自 $e/Ua，逐行等价）：明星覆盖优先，其余取基础表，按 dex 升序 */
BASE_ROSTER.push(...HOENN_BASE, ...SINNOH_BASE, ...UNOVA_BASE);
Object.assign(HEIGHT_WEIGHT, HOENN_HW, SINNOH_HW, UNOVA_HW);
const starSet = new Set(STAR_ROSTER.map((e) => e[0]));
export const POKEMON_LIST = [...STAR_ROSTER, ...BASE_ROSTER.filter((e) => !starSet.has(e[0]))]
  .sort((a, b) => a[0] - b[0])
  .map(buildEntry);

const POKEMON_MAP = new Map([...POKEMON_LIST, ...MYTHICAL_ROSTER.map(buildEntry)].map((p) => [p.dex, p]));

/** 按 dex 取精灵基础档案（翻译自 ue，逐行等价） */
export function getPokemon(dex) {
  const p = POKEMON_MAP.get(dex);
  if (!p) throw new Error("Unknown Pokémon #" + dex);
  return p;
}

/** 按 dex+个体加成构造比赛个体（翻译自 ot，逐行等价） */
export function buildPlayer(dex, bonus) {
  const base = getPokemon(dex);
  const stats = { ...base.r };
  for (const k of Object.keys(bonus)) stats[k] = Math.min(99, stats[k] + (bonus[k] != null ? bonus[k] : 0));
  const ovr = calcOVR(base.pos, stats);
  return { ...base, r: stats, ovr, archetype: calcArchetype(base.pos, stats, ovr), size: sizeFactor(dex, stats) };
}

/** 是否补充表精灵（翻译自 ja，逐行等价） */
export function isMythical(dex) {
  return MYTHICAL_ROSTER.some((e) => e[0] === dex);
}

/** 八维标签（翻译自 Oe，逐字照抄） */
export const STAT_LABELS = {
  spd: "Speed",
  sht: "Shooting",
  ins: "Finishing",
  pas: "Passing",
  def: "Perimeter D",
  blk: "Blocking",
  reb: "Rebounding",
  hnd: "Handles",
};

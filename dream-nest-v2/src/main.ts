import { beech } from "./beech/beech";
import { run } from "./core/app";
import { currentPage, single } from "./core/ui";
import { forest } from "./forest/forest";
import { firefliesPage } from "./nest/fireflies";
import { flightPage } from "./nest/flight";
import { moonPage } from "./nest/moon";
import { nestPage } from "./nest/nest";
import { pocketPage } from "./nest/pocket";

const routes: Record<string, () => Promise<void>> = {
  index: () => run("梦林", "一只鸟在林间的光束里飞", forest),
  beech: () => run("水青冈", "一只鸟飞过水青冈林的四季", beech),
  nest: () => run("鸟巢", "把巢由内向外翻过来", nestPage),
  flight: () => run("飞迹", "枝条是冻住的飞行轨迹", flightPage),
  pocket: () => run("口袋", "小鸟把森林折成一只巢", pocketPage),
  moon: () => run("月眠", "月亮落进巢里，醒来是太阳", moonPage),
  fireflies: () => run("流萤", "每一只都是一盏真的灯", firefliesPage),
};
void (routes[currentPage()] ?? routes.index)();
if (single()) addEventListener("hashchange", () => location.reload());

import { auth } from "@/api/auth.api";

export const runApi = {
  load: () => auth.slotRequest("/api/play/run"),
  choose: body => auth.slotRequest("/api/play/choice", { body }),
};
export const startRun = () => auth.slotRequest("/api/play/run", { method: "POST" });
export const loadWallet = () => auth.slotRequest("/api/play/wallet");

export function demoApi() {
  let choices = [];
  const load = async () => {
    const block = await auth.publicRequest("/api/play/demo", { body: { choices } });
    if (!block) throw new Error("Chưa có nội dung chơi thử.");
    return block;
  };
  return {
    load,
    choose({ step, sceneId, optionId }) {
      choices = choices.slice(0, step);
      choices[step] = { sceneId, optionId };
      if (choices.length > 20) throw new Error("Đã hết lượt chơi thử.");
      return load();
    },
  };
}

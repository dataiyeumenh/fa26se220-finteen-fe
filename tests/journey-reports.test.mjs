import { resolve } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

test("14-day reports respect privacy, evidence references and completion states", async () => {
  const vite = await createServer({ configFile:false, resolve:{alias:{"@":resolve("src")}}, cacheDir:".vite-test/journey-reports", optimizeDeps:{noDiscovery:true, include:[]}, server:{middlewareMode:true,hmr:false,watch:null,ws:false}, appType:"custom" });
  try {
    const { Report } = await vite.ssrLoadModule("/src/pages/LearnerReport/components/LearnerReportContent.jsx");
    const { ClassReport } = await vite.ssrLoadModule("/src/pages/Teacher/Reports/components/TeacherReportsContent.jsx");
    const render = (component,data) => renderToStaticMarkup(React.createElement(MemoryRouter,null,
      React.createElement(component,{data,groupId:"g"})));
    for (const role of ["Parent", "Teacher"]) {
      const { default: Content } = await vite.ssrLoadModule(
        "/src/pages/" + role + "/Reports/components/" + role + "ReportsContent.jsx"
      );
      const mount = reportState => renderToStaticMarkup(React.createElement(MemoryRouter,null,
        React.createElement(Content,{reportState})));
      assert.match(mount({loading:true}), /Đang tải báo cáo/);
      assert.match(mount({rows:[],loading:false}), /Tải lại trang/);
      const state = { choices:[], group:{id:"g"}, groups:{data:[]}, detail:{loading:true} };
      assert.match(mount(state), /Đang tải báo cáo/);
      assert.match(mount({...state,detail:{error:"Lỗi kết nối"}}), /Thử lại/);
    }
    const child = {
      learner:{displayName:"An"}, day:6, overall:{text:"Kết luận mẫu",cards:[32]},
      cards:[{id:32,day:4,line:"Chọn dép",skipped:"FAST"},{id:0,day:1,line:"Góp xu"}],
      remembered:{card:0,again:"DIFFERENT"}, sections:[]
    };
    for (const state of ["NOT_STARTED","PLAYING","STOPPED"]) {
      assert.doesNotMatch(render(Report,{...child,state}),/Kết luận mẫu|Chọn dép|Góp xu/);
    }
    for (const state of ["PREPARING","READY"]) {
      const html = render(Report,{...child,state});
      for (const text of ["Chọn dép","Góp xu","Chưa có nét nào nổi hẳn","Bấm quá nhanh","muốn làm khác"]) assert.ok(html.includes(text));
    }
    const coins = { goal:100, days:Array.from({length:14},(_,i) => ({
      day:i+1, in:7, out:1, end:(i+1)*6, lines:[]
    })) };
    const reportWithCoins = render(Report,{...child,state:"READY",coins});
    assert.match(reportWithCoins,/98 xu/);
    assert.match(reportWithCoins,/84 xu/);
    assert.match(reportWithCoins,/không có thay đổi số xu/);
    assert.doesNotMatch(render(Report,{...child,state:"PLAYING",coins}),/coin-report/);
    assert.doesNotMatch(render(Report,{...child,state:"READY"}),/coin-report/);
    assert.match(render(Report,{...child,state:"READY"}),/chưa có dữ liệu xu/);
    const emptyDays = coins.days.map(({day,end}) => ({ day,end,in:0,out:0 }));
    assert.match(render(Report,{...child,state:"READY",coins:{goal:100,days:emptyDays}}),/coin-plot/);
    const group = {
      state:"READY", learners:[{slotId:"one",displayName:"An",state:"PREPARING"}],
      overall:{text:"Nhận xét mẫu",basedOn:5},progress:{finished:7,playing:1,notStarted:2},
      measures:Array.from({length:14},(_,key)=>({key,label:"Mặt "+key,both:1,mixed:2,neither:3,unsure:1}))
    };
    for (const data of [{...group,state:"WAITING"},{...group,progress:{...group.progress,finished:4}}]) {
      const html = render(ClassReport,data);
      assert.doesNotMatch(html,/Nhận xét mẫu|jr-measure/);
      assert.match(html,/learners\/one/);
    }
    const html = render(ClassReport,group);
    assert.equal(html.match(/class="jr-measure"/g).length,14);
    assert.match(html,/Viết lúc có 5 em/);
    assert.equal(html.match(/>An</g).length,1);
  } finally {
    await vite.close();
  }
});

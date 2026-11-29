# Đề xuất báo cáo từng chương có bối cảnh và nhận xét có căn cứ

**Ngày lập:** 25/11/2026, giờ Việt Nam.  
**Trạng thái:** Đề xuất chờ lead duyệt; contract và các trường mới bên dưới chưa được triển khai.  
**Phạm vi:** Báo cáo từng chương cho phụ huynh. Không đưa lại phần Tổng quan kiến thức đã được yêu cầu bỏ khỏi giao diện; không đổi công thức chấm điểm hoặc tự tính lại kết quả chơi cũ.

## 1. Vấn đề và kết quả mong muốn

Báo cáo hiện kể lựa chọn của trẻ nhưng thiếu tình huống, mục tiêu và điều kiện lúc lựa chọn. Phụ huynh không chơi game sẽ khó hiểu những dòng như “Mua ngay với giá 250.000đ”, “Chọn máy A” hoặc “Rút cuối tháng thứ ba”. Một số nhận xét còn suy ra mức độ cân nhắc của trẻ từ nhãn của phương án.

Đề xuất báo cáo trả lời bốn câu hỏi:

1. Nhân vật trong chương đang gặp tình huống gì, cần đạt mục tiêu nào?
2. Bé đã chọn phương án nào trong tình huống đó?
3. Lựa chọn làm thay đổi điều gì trong mô phỏng?
4. Từ bằng chứng đã ghi nhận, phụ huynh có thể cùng bé ôn lại điều gì?

Nguyên tắc: **kể lại tình huống và hành động được ghi nhận; giải thích hệ quả theo kịch bản; giới hạn nhận xét trong phạm vi bài học**. Không suy luận tính cách hoặc thói quen ngoài đời từ một lựa chọn.

## 2. Căn cứ và phạm vi xác minh

Đã đối chiếu:

- [Khung kiến thức FinTeen v3](FinTeen_Financial_Knowledge_Framework_v3_money_fixed.docx), đặc biệt mục 1, 7 và 8: mục tiêu quan sát được, tiêu chí đánh giá và giới hạn suy luận từ gameplay.
- [GDD v3](FinTeen_Game_Design_Document_GDD_v3_money_fixed.docx), cấu trúc tương tác và mục 7 về kiểm tra thông tin, tính toán/so sánh, lập kế hoạch và phản tư.
- [Bàn giao lead ngày 24/11](ban-giao-lead-2026-11-24.md), phần bảng 98 lựa chọn: phân biệt quyết định chính, phản tư, đi tiếp, xác nhận và giao dịch theo tháng.
- [Báo cáo duyệt nội dung](bao-cao-duyet-noi-dung-2026-11-23.md) và [đối chiếu sửa khung v3](doi-chieu-sua-khung-v3-2026-11-24.md).
- API công khai: `GET /api/content/current` trả bản `2.7.3`, phát hành ngày 25/11/2026 lúc 15:49 giờ Việt Nam; đã đọc nội dung CH01–CH08 của bản này. Đây là kết quả tại thời điểm rà soát, không phải cấu hình cố định cho các lần phát hành sau.
- Response báo cáo hồ sơ Linh, đã hoàn thành chương 1–6; nội dung chương 1 bản `2.7.2` để đối chiếu kết quả chơi trước phát hành mapping.
- Code FE: [payload kết chương](../../src/pages/Kid/Dashboard/components/game/playBatch.js), [ghi lựa chọn](../../src/pages/Kid/Dashboard/components/game/VisualNovelPlayer.jsx), [báo cáo phụ huynh](../../src/pages/LearnerReport/components/LearnerReportContent.jsx), [báo cáo cuối chương phía trẻ](../../src/pages/Kid/Dashboard/components/game/chapterReport.js).

Chưa kiểm tra trực tiếp code BE hoặc dữ liệu lưu trữ nội bộ của BE. Những đề xuất về lưu snapshot, schema và nguồn đầu vào sinh nhận xét cần BE xác nhận khả năng đáp ứng.

## 3. Các vấn đề quan sát được

| Hiện trạng | Ảnh hưởng | Đề xuất xử lý |
|---|---|---|
| Chương 1 chỉ hiện lựa chọn mua món đồ 250.000đ | Không biết nhân vật có bao nhiêu tiền và phải giữ tiền cho việc gì | Bổ sung số tiền ban đầu, khoản cần giữ và thời hạn; giải thích hệ quả trong mô phỏng |
| Nhận xét “Bé chưa có bước cân nhắc kỹ lưỡng” hoặc “Bé rất chủ động và cẩn trọng” | Vượt quá điều có thể chứng minh từ một lựa chọn | Dùng câu ghi nhận hành động; chỉ nhận xét kỹ năng khi có bằng chứng và tiêu chí tương ứng |
| Chương 2 nhắc thiếu dữ liệu về nguồn thu nhập/chọn nghề | Chưa sát trọng tâm lập ngân sách, tiết kiệm và sửa xe của tình huống | Rà soát đầu vào sinh nhận xét, `coreKnowledgeUnits` và minh chứng thật; không chỉ sửa câu chữ |
| Danh sách chứa cả “Xác nhận mua” và “Tiếp tục phần phản tư” | Tạo cảm giác đây đều là những quyết định tài chính độc lập | Phân loại, gộp bước xác nhận và loại thao tác đi tiếp khỏi danh sách quyết định chính |
| Câu phản tư được trình bày như hành động trong câu chuyện | Chọn lời giải thích có thể bị hiểu thành đã thực hiện hành động | Tách thành phần “Khi nhìn lại tình huống” |
| Nhận xét dạng văn bản lặp lại danh sách lựa chọn và điểm | Báo cáo dài nhưng thiếu thông tin giúp hiểu lựa chọn | Chia nội dung có cấu trúc, mỗi phần có một vai trò |

API hiện đã có `summary.sections` bên cạnh `summary.text`, nhưng các section chủ yếu vẫn là nhãn phương án và câu nhận xét. Chúng chưa cung cấp đầy đủ bối cảnh, ràng buộc, loại thao tác và hệ quả để FE trình bày độc lập.

## 4. Bố cục báo cáo đề xuất

Giữ báo cáo trong từng chương, theo thứ tự:

1. **Tình huống của chương:** khoảng hai câu, nêu nhân vật, mục tiêu và ràng buộc cần thiết.
2. **Bé đã chọn gì?:** mỗi quyết định có tình huống/câu hỏi, lựa chọn của bé và hệ quả xác định được trong mô phỏng.
3. **Kết quả hoạt động:** giữ hai thẻ mini-game và hậu trắc dạng `6/6 câu đúng`, không mở lại chi tiết bài làm trên màn hình này.
4. **Gợi ý cùng bé trao đổi:** một ghi nhận có căn cứ và một câu hỏi phụ huynh có thể hỏi bé. Không kể lại toàn bộ danh sách lựa chọn.

Phần phản tư có thể mở rộng riêng. Chỉ hiện lịch sử đổi lựa chọn khi có dữ liệu lưu thật. Không đưa tên kỹ thuật, mã cảnh, rubric I/C/P hoặc trạng thái nội bộ vào nội dung dành cho phụ huynh.

### Ví dụ mẫu: chương 1

Mẫu dưới dựa trên kịch bản công khai đã đối chiếu và lựa chọn mua ngay được lưu trong báo cáo. Khi tạo báo cáo thật cần xác nhận lại dữ kiện đúng biến thể bé đã chơi.

> **Chương 1 · Tiền đầu tiên**  
> **Tình huống:** An có 500.000đ, trong đó cần giữ 300.000đ để đóng học vẽ vào ngày 28. An được rủ mua một món đồ giá 250.000đ.  
> **Lựa chọn của bé:** Mua ngay tại cửa hàng với giá 250.000đ.  
> **Hệ quả trong mô phỏng:** Nhân vật còn 250.000đ, thiếu 50.000đ so với học phí cần giữ.  
> **Kết quả:** Mini-game 6/6 câu đúng; hậu trắc 2/6 câu đúng.  
> **Gợi ý trao đổi:** “Nếu để riêng 300.000đ cho học phí, An còn bao nhiêu tiền có thể chi?”

Không diễn giải điểm hai hoạt động thành kết luận chung về mức hiểu: chúng có thể kiểm tra những nội dung khác nhau. Không đổi câu mô tả hệ quả thành nhận xét tính cách như “bé mua sắm bốc đồng”.

### Ví dụ mẫu: chương 5

Thay vì chỉ ghi “Bé dự tính rút cuối tháng thứ ba”, cần đặt lựa chọn trong mục tiêu dùng tiền cho khóa học cuối tháng 3 và điều kiện của tài khoản đã chọn. Nếu đã xác định bé chọn tài khoản kỳ hạn 12 tháng và dự tính rút tháng 3, báo cáo giải thích điều kiện rút trước hạn theo đúng sản phẩm mô phỏng. Không mặc định bé thực sự đã rút tiền hoặc đã nhận lãi nếu đây mới là kế hoạch/dự báo.

## 5. Bối cảnh cần biên soạn cho tám chương

| Chương | Bối cảnh tối thiểu | Các quyết định cần giải thích |
|---|---|---|
| CH01 — Tiền đầu tiên | Khoản tiền ban đầu; tiền học cần giữ; hạn đóng; giá và điều kiện mua món đồ | Mua ngay, chờ hoặc so tổng chi phí rồi hoãn mua |
| CH02 — Tháng đầu tiên và mục tiêu lớn | Thu nhập mô phỏng 3 triệu/tháng; mục tiêu laptop 6 triệu; khoản sửa xe 200.000đ | Lộ trình tiết kiệm và nguồn trả khoản phát sinh |
| CH03 — Công việc đầu tiên | Lịch học/thời gian có thể làm; kỹ năng; thu nhập thực nhận và tháng thu nhập thấp | Kiểm chứng lời giới thiệu; chọn hoặc sửa kế hoạch công việc |
| CH04 — Mua thông minh | Có 2,5 triệu; dành 500.000đ cho khoản khác; tổng chi phí năm đầu tối đa 2 triệu; nhu cầu học tập | Chọn máy; xử lý phụ phí/hóa đơn; giữ hoặc hủy thuê bao |
| CH05 — Ngân hàng và lãi | Tiền cần dùng cho khóa học cuối tháng 3; thông tin nhà cung cấp; lãi, phí và điều kiện rút | Kiểm chứng thông tin; chọn tài khoản và kế hoạch dùng tiền |
| CH06 — Mượn tiền có dễ không? | Mục tiêu laptop; phương án chờ/tiết kiệm/vay; tổng chi phí và nghĩa vụ còn phải trả | Kế hoạch mua máy; cách tính tiếp phần nợ sau trả tối thiểu |
| CH07 — Biến cố bất ngờ | Chi y tế; tiền dùng được ngay; điều kiện bảo hiểm; tin nhắn yêu cầu thông tin | Nguồn chi trả; xử lý tin nhắn; kênh hỗ trợ và hồ sơ |
| CH08 — Tiền sinh tiền và kế hoạch 18 tuổi | Khoản tiền cho mục tiêu học tập; thời điểm cần tiền; phân bổ đầu tư; tháng khó khăn | Phân bổ tiền; kiểm chứng lời mời; điều chỉnh kế hoạch |

Các con số trong bảng là dữ kiện của bản công khai đã kiểm tra, không phải hằng số dùng chung cho mọi biến thể. Không dùng đoạn bối cảnh chung để kết luận bé đã đi qua tất cả nhánh hoặc thực hiện mọi thao tác của chương.

## 6. Thiết kế nội dung báo cáo đi cùng cốt truyện

Đề xuất bổ sung metadata báo cáo có cấu trúc trong nội dung Studio, được reviewer duyệt cùng chương và đóng băng theo lần phát hành:

| Vị trí đề xuất | Nội dung |
|---|---|
| `metadata.reportContext` | Bối cảnh dành cho phụ huynh, mục tiêu, dữ kiện quan trọng và tham chiếu biến số |
| `scene.report` | Nhóm quyết định, loại thao tác, tiêu đề dễ hiểu, tình huống/câu hỏi, các dữ kiện cần dùng |
| `option.report` | Cách diễn đạt lựa chọn, quy tắc giải thích hệ quả, câu hỏi gợi ý phụ huynh |

Đây là tên trường đề xuất, không phải trường đã tồn tại trong contract hiện tại. Dữ kiện động phải được điền từ bản nội dung và nhánh thực tế, tránh chép giá/điều kiện thành nhiều bản văn độc lập dễ lệch nhau.

### Phân loại thao tác

| Loại đề xuất | Cách trình bày |
|---|---|
| `DECISION` | Quyết định chính: tình huống → lựa chọn → hệ quả |
| `PREFERENCE` | “Bé ưu tiên…”; không tự quy thành đúng/sai |
| `CONFIRMATION` | Gộp vào quyết định/giao dịch liên quan |
| `NAVIGATION` | Không hiện trong danh sách quyết định chính |
| `REFLECTION` | Tách thành “Khi nhìn lại tình huống, bé chọn lời giải thích…” |

Việc sửa quyết định là lịch sử của một quyết định, không nhất thiết là loại thao tác mới. Không phân loại chỉ bằng số phương án, tên mã cảnh hay cờ `deliberate`.

Áp dụng cụ thể:

- **CH03:** gom lựa chọn công việc và cảnh sửa theo cùng `choiceGroup`; tách hai câu reflection.
- **CH04:** gom theo mua máy, chứng từ/phụ phí và thuê bao. Xác nhận thanh toán đi cùng giao dịch; các nút thu phí theo tháng không thành quyết định độc lập. Ưu tiên cá nhân và phản tư trình bày riêng.
- **CH05:** gom theo `CH05_PROVIDER` và `CH05_PLAN`. Mở hồ sơ sản phẩm là bước xem dữ kiện; phải giữ bối cảnh tài khoản/nhánh đã chọn để giải thích thời điểm rút tiền. Không mô tả dự báo như giao dịch đã xảy ra.
- **CH06–CH08:** các nhóm quyết định hiện có có thể làm khóa gom: kế hoạch/trả nợ; chi trả/gian lận/hỗ trợ; phân bổ/kiểm chứng/kế hoạch. Cần duyệt lời dẫn và hệ quả theo từng phương án.

## 7. Game hiện gửi gì và cần bổ sung gì?

Payload kết chương hiện có `chapter`, `releaseVersion`, `finishedAt`, các lựa chọn `{ sceneId, optionId, chosenAt }`, và kết quả mini-game theo ô nhập `{ gameId, itemId, chosen, playedAt }`. FE bổ sung `attemptIndex` khi gửi. BE có thể dùng các tham chiếu này để tra cấu hình và tính lại theo tiêu chí của đúng bản chơi.

Payload hiện không gửi đầy đủ lịch sử xem dữ kiện, lý do tự giải thích của trẻ hoặc lịch sử sửa lựa chọn. Dù ledger trong bộ nhớ FE có thêm một số thông tin, chúng không tự trở thành bằng chứng đã lưu ở BE.

### Phạm vi tối thiểu đề xuất

- Lưu **`sceneId` thực tế ngay khi chọn**, rồi gửi giá trị đó. Hiện builder tìm lại cảnh đầu tiên khớp nhóm và mã phương án; các nhánh CH04 có trường hợp dùng lại mã phương án, nên không bảo đảm đó là cảnh thực tế.
- Giữ `choiceGroup`/`decisionId` để gom quyết định, đồng thời giữ cảnh và phương án cụ thể để xác định nhánh.
- BE xác nhận cách lưu/khôi phục phiên bản cá nhân hóa đã cấp cho bé: các biến đã được thay và các dữ kiện liên quan tới báo cáo.
- BE tiếp tục tự kiểm tra, chấm và tính hệ quả; không tin điểm hoặc kết luận do client gửi lên như nguồn chấm chính thức.

### Phần bổ sung khi muốn nhận xét sâu hơn

- Muốn nói “bé đã mở dữ kiện X”: cần sự kiện xem dữ kiện gắn phiên/chương/cảnh. Việc mở không chứng minh đã hiểu.
- Muốn nói “bé đã sửa từ A sang B”: cần lịch sử lựa chọn, không chỉ phương án cuối.
- Muốn nói “bé đã giải thích được lý do”: cần câu trả lời/lựa chọn phản tư cùng tiêu chí tương ứng; phân biệt chọn câu có sẵn với tự viết lời giải thích.

Không bắt buộc mở rộng toàn bộ telemetry để triển khai bản đầu. Khi thiếu các bằng chứng này, giới hạn báo cáo ở lựa chọn có hiệu lực và hệ quả xác định được.

## 8. Contract API báo cáo đề xuất

Giữ endpoint `GET /api/slots/{slotId}/report`, bổ sung có phiên bản vào từng phần tử `chapters[]`. Ví dụ dưới minh họa các trường mới cần duyệt, không phải response hiện tại; các phần điểm, hậu trắc và trạng thái đang có vẫn giữ nguyên.

```json
{
  "chapter": 1,
  "title": "Tiền đầu tiên",
  "releaseVersion": "2.7.2",
  "attemptIndex": 1,
  "reportSchemaVersion": 2,
  "context": {
    "status": "COMPLETE",
    "situation": "An đang cân nhắc mua một món đồ được bạn rủ.",
    "goal": "Giữ đủ tiền đóng học vẽ vào ngày 28.",
    "facts": [
      { "key": "initialMoney", "label": "Số tiền ban đầu", "value": 500000, "unit": "VND" },
      { "key": "reservedTuition", "label": "Khoản cần giữ cho học phí", "value": 300000, "unit": "VND" },
      { "key": "purchasePrice", "label": "Giá mua tại cửa hàng", "value": 250000, "unit": "VND" }
    ]
  },
  "decisions": [
    {
      "decisionId": "CH01_SC02_CHOICE",
      "sceneId": "CH01_SC02_CHOICE",
      "kind": "DECISION",
      "title": "Mua ngay hay giữ tiền cho học phí?",
      "situation": "Món đồ tại cửa hàng có giá 250.000đ.",
      "selected": {
        "optionId": "CH01_SC02_CHOICE_A",
        "text": "Mua ngay tại cửa hàng với giá 250.000đ."
      },
      "consequence": {
        "status": "DETERMINED",
        "text": "Trong mô phỏng, nhân vật còn 250.000đ, thiếu 50.000đ so với học phí cần giữ.",
        "factKeys": ["initialMoney", "reservedTuition", "purchasePrice"]
      },
      "revision": { "status": "UNKNOWN" },
      "parentPrompt": "Sau khi để riêng học phí, An còn bao nhiêu tiền có thể chi?"
    }
  ],
  "feedback": {
    "observations": [
      {
        "text": "Lựa chọn mua ngay khiến khoản tiền còn lại chưa đủ cho học phí trong tình huống này.",
        "decisionIds": ["CH01_SC02_CHOICE"]
      }
    ],
    "practice": [],
    "parentPrompts": ["Nếu muốn vừa giữ đủ học phí vừa mua món đồ, An có thể thay đổi kế hoạch như thế nào?"]
  }
}
```

Các quy ước cần chốt:

- `context.status`: `COMPLETE`, `PARTIAL`, `UNAVAILABLE`, phản ánh khả năng khôi phục bối cảnh, không phải mức hiểu của trẻ.
- `consequence.status`: `DETERMINED` hoặc `UNAVAILABLE`; thiếu dữ kiện thì không bịa số dư/hệ quả.
- `revision.status = UNKNOWN` khi không có lịch sử; không mặc định thành “không sửa”.
- Các nhận xét dựa trên câu chấm cần có tham chiếu bằng chứng tương ứng, ví dụ nguồn `MINIGAME`/`POST_TEST` và mã câu. BE cần xác nhận có lưu và truy xuất được mã câu gốc; nếu chỉ có điểm tổng thì chỉ mô tả điểm tổng.
- Dữ kiện tính toán phải truy vết đủ: ví dụ hệ quả mua đồ cần cả giá mua, khoản tiền trước lựa chọn và khoản học phí. Với các quyết định xuất hiện giữa chương, dùng số tiền trước quyết định đó; không mặc định dùng số tiền đầu chương.
- Response cho phụ huynh không cần mang toàn bộ nội dung game hoặc đáp án của mọi phương án. Chỉ trả bối cảnh cần thiết, lựa chọn đã lưu và phần giải thích liên quan.

## 9. Quy tắc tạo nhận xét và dữ liệu cũ

### Nhận xét có căn cứ

AI chỉ diễn đạt từ bối cảnh, lựa chọn, kết quả và hệ quả đã được xác định. Không tự tính số tiền, đặt động cơ hoặc thêm tình tiết. Mỗi nhận định cần truy vết được về dữ liệu hoặc mẫu câu đã duyệt.

| Có thể dùng | Không nên dùng khi chưa có bằng chứng |
|---|---|
| “Bé chọn phương án giữ tiền cho học phí.” | “Bé có tính kỷ luật cao.” |
| “Trong mô phỏng, nhân vật thiếu 50.000đ so với khoản cần giữ.” | “Bé mua sắm bốc đồng.” |
| “Bé chọn lời giải thích nhắc tới tổng chi phí.” | “Bé đã tự tính và phân tích đầy đủ.” |
| “Bài sau chương có 2/6 câu đúng.” | “Bé chưa hiểu tài chính” hoặc kết luận vượt quá nội dung đã kiểm tra |

Cờ `deliberate` không dùng độc lập để nhận xét quá trình suy nghĩ của trẻ. Mức nhận xét không được mạnh hơn mức bằng chứng. Khi AI không khả dụng, dùng dữ liệu có cấu trúc và mẫu câu đã duyệt để báo cáo vẫn đầy đủ bối cảnh.

### Phiên bản và lịch sử

- Bối cảnh phải gắn với lần chơi, chương, release và biến thể đã chơi; không ghép kết quả cũ với nội dung phát hành mới nhất.
- Đề xuất lưu snapshot dữ kiện báo cáo, hoặc tham chiếu tới bản nội dung bất biến kèm các biến cá nhân hóa đủ để dựng lại. BE chọn phương án lưu trữ và chính sách dữ liệu phù hợp.
- Với dữ liệu cũ: chỉ bổ sung bối cảnh nếu khôi phục được từ nguồn gốc. Không tạo lại lịch sử xem dữ kiện hoặc sửa lựa chọn vốn không được lưu.
- Nếu chỉ khôi phục được một phần, hiển thị lựa chọn gốc và ghi rõ thiếu bối cảnh; không dùng mặc định của bản công khai để giả làm dữ kiện cá nhân hóa.
- Có thể cần sinh lại bản diễn đạt nhận xét theo quy tắc mới; đây là cập nhật báo cáo, không tự chấm lại hoặc đổi kết quả cũ. Lead/BE cần chốt chính sách xử lý các bản `summary.text` đã lưu.

## 10. Phân công và lộ trình đề xuất

| Phần việc | Chủ trì | Kết quả cần duyệt |
|---|---|---|
| Bối cảnh, loại thao tác, lời dẫn, hệ quả và câu hỏi phụ huynh | Nội dung/lead | Metadata báo cáo cho từng chương, nhánh và phương án |
| Cảnh thực tế, nhóm quyết định và phiên bản cá nhân hóa | FE game + BE | Contract ghi kết quả đủ tham chiếu; không thay điểm chấm |
| Khôi phục/snapshot, giải thích hệ quả, bằng chứng và contract report | BE | Response có cấu trúc, hỗ trợ dữ liệu cũ và trạng thái thiếu bối cảnh |
| Prompt/mẫu câu và kiểm tra nhận xét | BE + nội dung | Không suy diễn từ nhãn phương án; fallback có căn cứ |
| Trình bày báo cáo | FE | Bối cảnh → lựa chọn/hệ quả → điểm → gợi ý trao đổi |

Đề xuất triển khai theo hai bước:

1. **Duyệt mẫu CH01 và CH05:** CH01 kiểm tra tiền cần giữ/hệ quả; CH05 kiểm tra nhánh tài khoản, kế hoạch và sự khác nhau giữa dự báo với giao dịch.
2. **Mở rộng CH02–CH08:** ưu tiên CH04 có nhiều bước xác nhận/thuê bao/nhánh sửa; kiểm tra dữ liệu mới và dữ liệu cũ trước khi phát hành.

## 11. Tiêu chí nghiệm thu

- Phụ huynh hiểu được mục tiêu và điều kiện của lựa chọn mà không cần mở game.
- CH01 giải thích được khoản tiền còn lại và khoản thiếu theo đúng dữ kiện đã chơi.
- CH05 nêu được tài khoản/điều kiện và thời điểm cần tiền; không gọi kế hoạch rút tiền là giao dịch đã thực hiện.
- CH04 không lặp lựa chọn mua máy thành nhiều quyết định độc lập qua các nút xác nhận; không biến nút đi tiếp thành bằng chứng hiểu bài.
- Câu phản tư được nhận diện là lời giải thích trẻ đã chọn, tách khỏi hành động trong câu chuyện.
- Không dùng `deliberate` hoặc thay đổi Money/stats làm bằng chứng duy nhất cho nhận định về năng lực hay quá trình suy nghĩ.
- Mỗi nhận xét có căn cứ truy vết được; các tỷ lệ và số tiền khớp dữ kiện, không do AI tự tạo.
- Nội dung và nhánh đúng bản đã chơi; không làm sai kết quả cũ sau phát hành mới.
- Thiếu dữ kiện có trạng thái rõ; không mất lựa chọn gốc hoặc điền dữ kiện giả.
- Báo cáo vẫn hoạt động khi AI không khả dụng; FE không phải phân tích lại đoạn văn để dựng bối cảnh.

## 12. Các quyết định đề nghị lead duyệt

| Nội dung | Phương án đề xuất | Quyết định của lead |
|---|---|---|
| Bố cục báo cáo | Bối cảnh → lựa chọn và hệ quả → điểm → gợi ý trao đổi | Chờ duyệt |
| Nguồn bối cảnh/hệ quả | Biên soạn trong nội dung; duyệt cùng chương; tính theo dữ kiện đã chơi | Chờ duyệt |
| Phân loại lựa chọn | Tách quyết định, ưu tiên, xác nhận, điều hướng và phản tư | Chờ duyệt |
| Vai trò AI | Diễn đạt có căn cứ, không tự đặt bối cảnh/hệ quả hoặc động cơ | Chờ duyệt |
| Phạm vi dữ liệu game mới | Trước mắt giữ cảnh thực tế/nhóm quyết định/biến thể; telemetry sâu duyệt riêng | Chờ duyệt |
| Báo cáo cũ | Khôi phục phần có nguồn; ghi thiếu bối cảnh khi cần; duyệt việc sinh lại nhận xét | Chờ duyệt |
| Mẫu thử | CH01 và CH05 trước, sau đó áp dụng tám chương | Chờ duyệt |

Tài liệu này là đề xuất thiết kế. Việc tạo tài liệu không thực hiện thay đổi API, prompt BE, dữ liệu Studio, bản phát hành hoặc điểm của người học.

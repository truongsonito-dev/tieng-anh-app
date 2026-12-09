import { M1_COLLOCS, M1_SENTENCES, M1_WORDS } from "./content/month1";

// Nội dung học: thêm từ / câu / tình huống mới ngay trong file này.

export type Topic = "site" | "day" | "biz" | "trv" | "greet" | "num" | "fam" | "food" | "home" | "verb" | "adj" | "mine";

export const TOPICS: Record<Topic, string> = {
  site: "Công trường",
  day: "Giao tiếp",
  biz: "Khách hàng",
  trv: "Du lịch",
  greet: "Chào hỏi",
  num: "Số, giờ, tiền",
  fam: "Gia đình",
  food: "Ăn uống",
  home: "Nhà cửa",
  verb: "Động từ",
  adj: "Tính từ",
  mine: "Của tôi",
};

export type Word = { id: string; en: string; ipa: string; vi: string; ex: string; t: Topic };

export type Deck = "word" | "colloc" | "mine";
export const DECKS: [Deck, string][] = [
  ["word", "Từ đơn"],
  ["colloc", "Cụm từ"],
  ["mine", "Của tôi"],
];

// id cố định để tiến độ đã lưu không bị lệch khi thêm từ mới: luôn thêm vào CUỐI mảng.
const RAW: [string, string, string, string, Topic][] = [
  ["foundation", "/faʊnˈdeɪʃn/", "móng nhà", "The foundation needs three more days.", "site"],
  ["column", "/ˈkɑːləm/", "cột", "We are pouring the columns today.", "site"],
  ["beam", "/biːm/", "dầm", "The beam is twenty centimeters wide.", "site"],
  ["slab", "/slæb/", "sàn bê tông", "We will cast the second-floor slab next week.", "site"],
  ["rebar", "/ˈriːbɑːr/", "thép cốt bê tông", "Please check the rebar before pouring.", "site"],
  ["formwork", "/ˈfɔːrmwɜːrk/", "cốp pha", "The formwork will be removed after seven days.", "site"],
  ["concrete", "/ˈkɑːŋkriːt/", "bê tông", "The concrete truck arrives at eight.", "site"],
  ["brick", "/brɪk/", "gạch xây", "We need ten thousand bricks.", "site"],
  ["plaster", "/ˈplæstər/", "vữa trát, trát tường", "The plaster is still wet.", "site"],
  ["tile", "/taɪl/", "gạch ốp lát", "Which tiles do you like for the kitchen?", "site"],
  ["waterproofing", "/ˈwɔːtərpruːfɪŋ/", "chống thấm", "Waterproofing is very important for the roof.", "site"],
  ["scaffolding", "/ˈskæfəldɪŋ/", "giàn giáo", "Be careful on the scaffolding.", "site"],
  ["drawing", "/ˈdrɔːɪŋ/", "bản vẽ", "Can I see the drawings, please?", "site"],
  ["worker", "/ˈwɜːrkər/", "thợ, công nhân", "We have twelve workers on site.", "site"],
  ["schedule", "/ˈskedʒuːl/", "lịch, tiến độ", "We are on schedule.", "day"],
  ["appointment", "/əˈpɔɪntmənt/", "cuộc hẹn", "I have an appointment at ten.", "day"],
  ["weather", "/ˈweðər/", "thời tiết", "The weather is bad today.", "day"],
  ["delay", "/dɪˈleɪ/", "chậm trễ", "Sorry for the delay.", "day"],
  ["available", "/əˈveɪləbl/", "rảnh, có sẵn", "Are you available tomorrow?", "day"],
  ["recommend", "/ˌrekəˈmend/", "đề xuất, khuyên", "I recommend this color.", "day"],
  ["appreciate", "/əˈpriːʃieɪt/", "cảm kích", "I really appreciate your help.", "day"],
  ["busy", "/ˈbɪzi/", "bận", "I am busy this morning.", "day"],
  ["client", "/ˈklaɪənt/", "khách hàng", "My client wants a bigger kitchen.", "biz"],
  ["contractor", "/ˈkɑːntræktər/", "nhà thầu", "I am a building contractor.", "biz"],
  ["contract", "/ˈkɑːntrækt/", "hợp đồng", "Please read the contract carefully.", "biz"],
  ["quotation", "/kwoʊˈteɪʃn/", "bảng báo giá", "I will send you the quotation tonight.", "biz"],
  ["estimate", "/ˈestɪmət/", "ước tính, dự toán", "This is only an estimate.", "biz"],
  ["deposit", "/dɪˈpɑːzɪt/", "tiền đặt cọc", "The deposit is thirty percent.", "biz"],
  ["budget", "/ˈbʌdʒɪt/", "ngân sách", "What is your budget?", "biz"],
  ["deadline", "/ˈdedlaɪn/", "hạn chót", "The deadline is the end of June.", "biz"],
  ["progress", "/ˈprɑːɡres/", "tiến độ, tiến triển", "Let me show you the progress.", "biz"],
  ["handover", "/ˈhændoʊvər/", "bàn giao", "The handover will be in July.", "biz"],
  ["reservation", "/ˌrezərˈveɪʃn/", "đặt chỗ", "I have a reservation for two nights.", "trv"],
  ["departure", "/dɪˈpɑːrtʃər/", "khởi hành", "The departure time is 6 a.m.", "trv"],
  ["luggage", "/ˈlʌɡɪdʒ/", "hành lý", "Where can I leave my luggage?", "trv"],
  ["receipt", "/rɪˈsiːt/", "hóa đơn, biên lai", "Can I have a receipt, please?", "trv"],
];

const BASE_WORDS: Word[] = RAW.map((a, i) => ({ id: "w" + i, en: a[0], ipa: a[1], vi: a[2], ex: a[3], t: a[4] }));
// Từ tháng 1 (id "m1w0"...), bỏ những từ đã có trong bộ gốc
const M1W: Word[] = M1_WORDS.map((a, i) => ({ id: "m1w" + i, en: a[0], ipa: a[1], vi: a[2], ex: a[3], t: a[4] })).filter(
  (w) => !BASE_WORDS.some((b) => b.en === w.en),
);
export const WORDS: Word[] = [...BASE_WORDS, ...M1W];

// Cụm từ đi kèm (collocation): học nguyên cụm để nói tự nhiên.
// id dạng "c0", "c1"... Thêm cụm mới vào CUỐI mảng.
const RAW_COLLOC: [string, string, string, Topic][] = [
  // Công trường
  ["pour concrete", "đổ bê tông", "We will pour concrete for the slab tomorrow.", "site"],
  ["lay bricks", "xây gạch", "The workers are laying bricks on the second floor.", "site"],
  ["tie rebar", "buộc thép", "Please tie the rebar before the inspection.", "site"],
  ["set up scaffolding", "dựng giàn giáo", "We need to set up scaffolding around the house.", "site"],
  ["remove the formwork", "tháo cốp pha", "We can remove the formwork after seven days.", "site"],
  ["dig the foundation", "đào móng", "The excavator will dig the foundation this week.", "site"],
  ["level the ground", "san phẳng mặt bằng", "First, we level the ground and compact it.", "site"],
  ["take measurements", "đo đạc", "I came to take measurements for the stairs.", "site"],
  ["apply waterproofing", "làm chống thấm", "We apply waterproofing on the roof and bathrooms.", "site"],
  ["install the windows", "lắp cửa sổ", "The team will install the windows next Monday.", "site"],
  ["paint the walls", "sơn tường", "We paint the walls after the plaster is dry.", "site"],
  ["check the quality", "kiểm tra chất lượng", "I check the quality of the concrete every day.", "site"],
  ["follow safety rules", "tuân thủ an toàn", "Everyone must follow safety rules on site.", "site"],
  ["wear a helmet", "đội mũ bảo hộ", "Please wear a helmet when you enter the site.", "site"],
  ["deliver materials", "giao vật tư", "The supplier will deliver materials at 7 a.m.", "site"],
  // Làm việc với khách
  ["sign a contract", "ký hợp đồng", "We can sign the contract this Friday.", "biz"],
  ["pay a deposit", "đặt cọc", "You pay a deposit of thirty percent first.", "biz"],
  ["make a payment", "thanh toán", "The next payment is due after the roof is finished.", "biz"],
  ["send a quotation", "gửi báo giá", "I will send you a quotation tomorrow morning.", "biz"],
  ["give an estimate", "đưa ra ước tính", "I can give you a rough estimate today.", "biz"],
  ["meet the deadline", "kịp hạn", "Don't worry, we will meet the deadline.", "biz"],
  ["fall behind schedule", "chậm tiến độ", "We fell behind schedule because of the rain.", "biz"],
  ["make a site visit", "đi xem công trình", "Would you like to make a site visit this weekend?", "biz"],
  ["raise a concern", "nêu vấn đề, băn khoăn", "The owner raised a concern about the cracks.", "biz"],
  ["solve a problem", "giải quyết vấn đề", "We solved the problem with the drainage.", "biz"],
  ["make a change", "thay đổi", "Can we make a change to the kitchen design?", "biz"],
  ["stay within budget", "trong ngân sách", "We will try to stay within your budget.", "biz"],
  ["hand over the house", "bàn giao nhà", "We plan to hand over the house in June.", "biz"],
  ["keep you updated", "cập nhật cho anh/chị", "I will keep you updated every week.", "biz"],
  // Giao tiếp hằng ngày
  ["make an appointment", "đặt hẹn", "I would like to make an appointment for Tuesday.", "day"],
  ["have a meeting", "họp", "We have a meeting with the client at ten.", "day"],
  ["take a break", "nghỉ giải lao", "Let's take a break for fifteen minutes.", "day"],
  ["make a phone call", "gọi điện", "I need to make a phone call to the supplier.", "day"],
  ["give someone a ride", "chở ai đó", "I can give you a ride to the site.", "day"],
  ["catch up later", "nói chuyện sau", "I'm busy now. Can we catch up later?", "day"],
  ["do me a favor", "giúp tôi một việc", "Could you do me a favor and check the drawings?", "day"],
  ["make sense", "hợp lý, dễ hiểu", "Your idea makes sense to me.", "day"],
  ["pay attention", "chú ý", "Please pay attention to the electrical wires.", "day"],
  ["have a look", "xem qua", "Can you have a look at this crack?", "day"],
  ["run late", "bị trễ", "Sorry, I'm running late. I'll be there in ten minutes.", "day"],
];

const BASE_COLLOCS: Word[] = RAW_COLLOC.map((a, i) => ({ id: "c" + i, en: a[0], ipa: "", vi: a[1], ex: a[2], t: a[3] }));
const M1C: Word[] = M1_COLLOCS.map((a, i) => ({ id: "m1c" + i, en: a[0], ipa: "", vi: a[1], ex: a[2], t: a[3] })).filter(
  (w) => !BASE_COLLOCS.some((b) => b.en === w.en),
);
export const COLLOCS: Word[] = [...BASE_COLLOCS, ...M1C];
export const COLLOC_IDS = new Set(COLLOCS.map((w) => w.id));

export type STopic = "chao" | "so" | "ngay" | "an" | "gd" | "di" | "viec";

export const S_TOPICS: Record<STopic, string> = {
  chao: "Chào hỏi",
  so: "Số, giờ, tiền",
  ngay: "Hằng ngày",
  an: "Ăn uống, mua sắm",
  gd: "Gia đình, sở thích",
  di: "Đi lại, du lịch",
  viec: "Công việc",
};

export type Sentence = { en: string; vi: string; t: STopic };

export const SENTENCES: Sentence[] = (
  [
    // Chào hỏi, giới thiệu
    ["Good morning. How are you today?", "Chào buổi sáng. Hôm nay anh khỏe không?", "chao"],
    ["I'm fine, thank you. And you?", "Tôi khỏe, cảm ơn. Còn anh?", "chao"],
    ["My name is Son. I'm from Vung Tau.", "Tôi tên là Sơn. Tôi đến từ Vũng Tàu.", "chao"],
    ["Nice to meet you. Where are you from?", "Rất vui được gặp anh. Anh đến từ đâu?", "chao"],
    ["I'm thirty-nine years old.", "Tôi ba mươi chín tuổi.", "chao"],
    ["What do you do for a living?", "Anh làm nghề gì?", "chao"],
    ["Sorry, could you say that again more slowly?", "Xin lỗi, anh nói lại chậm hơn được không?", "chao"],
    ["How do you spell your name?", "Tên anh đánh vần thế nào?", "chao"],
    ["See you tomorrow. Have a nice day!", "Hẹn gặp ngày mai. Chúc một ngày tốt lành!", "chao"],
    // Hằng ngày: giờ giấc, thời tiết, điện thoại
    ["What time is it now?", "Bây giờ là mấy giờ?", "ngay"],
    ["It's half past seven in the morning.", "Bây giờ là bảy giờ rưỡi sáng.", "ngay"],
    ["I usually get up at six o'clock.", "Tôi thường dậy lúc sáu giờ.", "ngay"],
    ["The weather is very hot today.", "Hôm nay trời rất nóng.", "ngay"],
    ["It's going to rain this afternoon.", "Chiều nay trời sẽ mưa.", "ngay"],
    ["What day is it today?", "Hôm nay là thứ mấy?", "ngay"],
    ["Can I call you back in ten minutes?", "Mười phút nữa tôi gọi lại cho anh được không?", "ngay"],
    ["What's your phone number?", "Số điện thoại của anh là gì?", "ngay"],
    ["I'm a little tired today.", "Hôm nay tôi hơi mệt.", "ngay"],
    ["Let's meet at the coffee shop at three.", "Hẹn gặp ở quán cà phê lúc ba giờ nhé.", "ngay"],
    // Ăn uống, mua sắm
    ["I would like a coffee with milk, please.", "Cho tôi một ly cà phê sữa.", "an"],
    ["Can I see the menu, please?", "Cho tôi xem thực đơn được không?", "an"],
    ["This food is delicious.", "Món này ngon quá.", "an"],
    ["Could we have the bill, please?", "Cho chúng tôi tính tiền nhé.", "an"],
    ["How much is this shirt?", "Cái áo này bao nhiêu tiền?", "an"],
    ["Do you have a bigger size?", "Có cỡ lớn hơn không?", "an"],
    ["Can I pay by card?", "Tôi trả bằng thẻ được không?", "an"],
    ["What time does the store open?", "Cửa hàng mấy giờ mở cửa?", "an"],
    ["I'm just looking, thank you.", "Tôi chỉ xem thôi, cảm ơn.", "an"],
    // Gia đình, sở thích
    ["I have a wife and two children.", "Tôi có vợ và hai con.", "gd"],
    ["My son is ten years old.", "Con trai tôi mười tuổi.", "gd"],
    ["On weekends, I go running by the beach.", "Cuối tuần tôi chạy bộ ven biển.", "gd"],
    ["I like watching football on TV.", "Tôi thích xem bóng đá trên TV.", "gd"],
    ["We often eat dinner together at home.", "Chúng tôi thường ăn tối cùng nhau ở nhà.", "gd"],
    ["I'm learning English every day.", "Tôi học tiếng Anh mỗi ngày.", "gd"],
    ["What do you do in your free time?", "Lúc rảnh anh thường làm gì?", "gd"],
    ["My family lives near the sea.", "Gia đình tôi sống gần biển.", "gd"],
    // Đi lại, du lịch
    ["How long does it take to get to the airport?", "Đi đến sân bay mất bao lâu?", "di"],
    ["Excuse me, where is the bathroom?", "Xin lỗi, nhà vệ sinh ở đâu?", "di"],
    ["Go straight and turn left at the corner.", "Đi thẳng rồi rẽ trái ở góc đường.", "di"],
    ["I have a reservation under the name Son.", "Tôi có đặt phòng tên Sơn.", "di"],
    ["Is breakfast included?", "Có bao gồm bữa sáng không?", "di"],
    ["Can you take a photo of us, please?", "Anh chụp giúp chúng tôi một tấm ảnh được không?", "di"],
    ["How far is it from here?", "Từ đây đến đó bao xa?", "di"],
    ["The traffic is very bad this morning.", "Sáng nay kẹt xe quá.", "di"],
    // Công việc, công trường
    ["Nice to meet you. I am Son, the contractor.", "Rất vui được gặp anh. Tôi là Sơn, nhà thầu.", "viec"],
    ["I have been working in construction for fifteen years.", "Tôi làm xây dựng được mười lăm năm rồi.", "viec"],
    ["We will pour the concrete on Monday morning.", "Chúng tôi sẽ đổ bê tông vào sáng thứ Hai.", "viec"],
    ["The foundation is finished, and we are working on the columns.", "Móng đã xong, chúng tôi đang làm cột.", "viec"],
    ["Could you send me the drawings by email?", "Anh gửi giúp tôi bản vẽ qua email được không?", "viec"],
    ["The project will take about six months.", "Công trình sẽ mất khoảng sáu tháng.", "viec"],
    ["We need to check the waterproofing before tiling.", "Cần kiểm tra chống thấm trước khi lát gạch.", "viec"],
    ["It is raining, so we have to stop work today.", "Trời mưa nên hôm nay phải nghỉ.", "viec"],
    ["Let us meet at the site at nine o'clock.", "Hẹn gặp ở công trình lúc chín giờ.", "viec"],
    ["Do you prefer a modern style or a classic style?", "Anh thích phong cách hiện đại hay cổ điển?", "viec"],
    ["The house has three bedrooms and two bathrooms.", "Nhà có ba phòng ngủ và hai phòng tắm.", "viec"],
    ["Please sign the contract and pay the first deposit.", "Anh vui lòng ký hợp đồng và đặt cọc đợt đầu.", "viec"],
    ["The workers will finish the second floor next week.", "Thợ sẽ xong tầng hai vào tuần sau.", "viec"],
    ["Is there anything else you want to change?", "Anh còn muốn thay đổi gì nữa không?", "viec"],
    ["The total cost depends on the materials you choose.", "Tổng chi phí tùy vào vật liệu anh chọn.", "viec"],
  ] as [string, string, STopic][]
)
  .concat(M1_SENTENCES)
  .filter(([en], i, all) => all.findIndex((x) => x[0] === en) === i) // bỏ câu trùng
  .map(([en, vi, t]) => ({ en, vi, t }));

export type Scenario = { title: string; desc: string; role: string; opener: string };

export const SCENARIOS: Scenario[] = [
  {
    title: "Chủ nhà đến xem công trình",
    desc: "AI đóng vai David, chủ nhà người Úc, đến hỏi tiến độ căn nhà anh đang xây.",
    role: "David, an Australian homeowner visiting his house under construction in Vung Tau. You ask the contractor about progress, problems, schedule and costs.",
    opener: "Hi Son! Good to see you. How is my house going this week?",
  },
  {
    title: "Báo giá xây nhà",
    desc: "AI là khách nước ngoài muốn xây nhà phố 5x18m, hỏi giá và thời gian.",
    role: "Emma, a foreign client who wants to build a 5x18 meter townhouse with two floors. You ask about price, time, materials and payment.",
    opener: "Hello, I want to build a house on a 5 by 18 meter lot. Can you help me?",
  },
  {
    title: "Quán cà phê",
    desc: "AI là nhân viên quán cà phê, anh gọi đồ uống và nói chuyện xã giao.",
    role: "a friendly barista at a coffee shop. Take the order and make small talk.",
    opener: "Good morning! What can I get for you today?",
  },
  {
    title: "Sân bay",
    desc: "AI là nhân viên làm thủ tục ở sân bay.",
    role: "an airline check-in staff member at the airport. Ask for passport, luggage and seat preference.",
    opener: "Good afternoon. Where are you flying to today?",
  },
  {
    title: "Nói chuyện tự do",
    desc: "AI là bạn nói chuyện, hỏi về một ngày của anh, công việc, gia đình, sở thích.",
    role: "a friendly English tutor chatting about the learner's day, work, family and hobbies.",
    opener: "Hi Son! How was your day today?",
  },
];

export const PHASES: [string, string][] = [
  ["Tháng 1", "Phát âm và câu nền tảng: chào hỏi, giới thiệu bản thân, số, giờ"],
  ["Tháng 2", "Giao tiếp hằng ngày: hẹn gặp, gọi điện, mua bán, chỉ đường"],
  ["Tháng 3", "Nói về công việc: nghề xây dựng, quy trình, vật liệu"],
  ["Tháng 4", "Làm việc với khách: báo giá, hợp đồng, tiến độ, xử lý vấn đề"],
  ["Tháng 5", "Trình bày dài hơn: kể chuyện, giải thích bản vẽ, thuyết phục"],
  ["Tháng 6", "Hội thoại tự do: nói liên tục 3–5 phút, sửa lỗi phản xạ"],
];

export const PLAN_START = "2026-12-03";
export const PLAN_DAYS = 180;

export type GoalKey = "v" | "s" | "d" | "c";
export const GOALS: Record<GoalKey, { n: number; label: string; tab: TabId }> = {
  v: { n: 15, label: "Ôn thẻ từ", tab: "the-tu" },
  s: { n: 5, label: "Luyện nói theo câu mẫu", tab: "luyen-noi" },
  d: { n: 5, label: "Nghe chép chính tả", tab: "nghe-chep" },
  c: { n: 6, label: "Trò chuyện với AI (lượt nói)", tab: "tro-chuyen" },
};

export type TabId = "hom-nay" | "the-tu" | "kiem-tra" | "luyen-noi" | "nghe-chep" | "bai-hat" | "tro-chuyen";
export const TABS: [TabId, string][] = [
  ["hom-nay", "Hôm nay"],
  ["the-tu", "Thẻ từ"],
  ["kiem-tra", "Kiểm tra"],
  ["luyen-noi", "Luyện nói"],
  ["nghe-chep", "Nghe chép"],
  ["bai-hat", "Bài hát"],
  ["tro-chuyen", "Trò chuyện AI"],
];

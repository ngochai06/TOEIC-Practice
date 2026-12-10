import { stories as travel } from "./travel-stories.js";
import { orbitStories, museumStories } from "./illustrated-stories.js";

export const series = [
  { title: "Trạm giao hàng quỹ đạo", genre: "Hoạt hình viễn tưởng", description: "Cùng robot Pip giao sáu khay dâu đến trường học trên Mặt Trăng.", art: "orbit", episodes: orbitStories },
  { title: "Hồ sơ cáo máy", genre: "Trinh thám bảo tàng", description: "Theo chân Mai lần dấu một hiện vật biết tự đi sau giờ đóng cửa.", art: "museum", episodes: museumStories },
  { title: "Chuyến công tác đầu tiên", genre: "Chuyện công sở", description: "Cùng Linh tìm lại chiếc vali và xoay xở trong ngày hội ẩm thực.", art: "story-cover", episodes: travel }
];
export const stories = series.flatMap(book => book.episodes);

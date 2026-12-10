// Term, Vietnamese meaning, English example, Vietnamese example, General American IPA.
const sets = [
  ["b1-commute", "B1 Speaking · Đi làm bằng phương tiện công cộng", "s3", `
commute|quãng đi lại thường ngày giữa nhà và nơi làm việc|My daily commute takes forty minutes by bus.|Tôi mất bốn mươi phút đi xe buýt từ nhà đến chỗ làm mỗi ngày.|kəˈmjuːt
fare|giá vé đi lại|The bus fare is lower than the cost of parking downtown.|Vé xe buýt rẻ hơn tiền đỗ xe ở trung tâm.|fɛr
a monthly pass|vé tháng|A monthly pass saves me money because I travel to work five days a week.|Vé tháng giúp tôi tiết kiệm vì tôi đi làm năm ngày mỗi tuần.|ə ˈmʌnθli pæs
cover the fare|trả tiền vé|My company could cover the fare for employees who take the bus.|Công ty tôi có thể trả tiền vé cho nhân viên đi xe buýt.|ˈkʌvɚ ðə fɛr
change buses|đổi tuyến xe buýt|I have to change buses once on the way to work.|Tôi phải đổi xe buýt một lần trên đường đi làm.|tʃeɪndʒ ˈbʌsɪz
a direct route|tuyến đi thẳng|There is a direct route from my neighborhood to the office.|Có một tuyến đi thẳng từ khu tôi ở đến văn phòng.|ə dəˈrɛkt ruːt
get off at|xuống xe ở|I get off at the stop opposite our building.|Tôi xuống xe ở trạm đối diện tòa nhà công ty.|ɡɛt ɔf æt
beat the traffic|đi sớm để tránh tắc đường|I take the first bus to beat the traffic.|Tôi đi chuyến xe buýt đầu tiên để tránh tắc đường.|biːt ðə ˈtræfɪk
a longer commute|quãng đi làm mất nhiều thời gian hơn|Staff at the new office have a longer commute and spend more on tickets.|Nhân viên ở văn phòng mới mất nhiều thời gian đi làm hơn và tốn thêm tiền vé.|ə ˈlɔŋɡɚ kəˈmjuːt
cut travel costs|giảm chi phí đi lại|Discounted train tickets would help the team cut travel costs.|Vé tàu giảm giá sẽ giúp nhóm bớt chi phí đi lại.|kʌt ˈtrævəl kɔsts
`],
  ["b1-welcome", "B1 Speaking · Đón đồng nghiệp mới", "s14", `
newcomer|người mới gia nhập|I would invite the newcomer to lunch with our team.|Tôi sẽ mời người mới ăn trưa cùng nhóm.|ˈnuːˌkʌmɚ
routine|nếp sinh hoạt hoặc trình tự công việc quen thuộc|Our morning routine starts with a short team meeting.|Thông lệ buổi sáng của nhóm tôi là bắt đầu bằng một cuộc họp ngắn.|ruːˈtiːn
show someone around|dẫn ai đó đi xem một nơi|It is easier to show someone around than to explain every room on a map.|Dẫn người mới đi một vòng dễ hơn chỉ từng phòng trên sơ đồ.|ʃoʊ ˈsʌmwʌn əˈraʊnd
introduce myself|tự giới thiệu|I would introduce myself and ask what name my new colleague prefers.|Tôi sẽ tự giới thiệu rồi hỏi đồng nghiệp mới muốn được gọi bằng tên nào.|ˌɪntrəˈduːs maɪˈsɛlf
feel welcome|cảm thấy được chào đón|A friendly greeting can help a new colleague feel welcome.|Một lời chào thân thiện có thể giúp đồng nghiệp mới cảm thấy được chào đón.|fiːl ˈwɛlkəm
get used to|làm quen dần với|It takes time to get used to a different schedule.|Cần có thời gian để quen với lịch làm việc khác.|ɡɛt juːst tə
settle in|dần quen với môi trường mới|Having a desk ready helps a new employee settle in.|Chuẩn bị sẵn bàn làm việc giúp nhân viên mới dễ hòa nhập.|ˈsɛtəl ɪn
get to know the team|làm quen với các thành viên trong nhóm|Lunch is a relaxed way to get to know the team.|Ăn trưa là một cách thoải mái để làm quen với cả nhóm.|ɡɛt tə noʊ ðə tiːm
explain the daily routine|giải thích trình tự công việc hằng ngày|I usually explain the daily routine before we start the first task.|Tôi thường giải thích trình tự công việc hằng ngày trước khi bắt đầu nhiệm vụ đầu tiên.|ɪkˈspleɪn ðə ˈdeɪli ruːˈtiːn
know who to ask|biết nên hỏi ai|I share our contact list so new staff know who to ask for help.|Tôi chia sẻ danh sách liên hệ để nhân viên mới biết nên nhờ ai giúp.|noʊ huː tə æsk
`],
  ["b1-meeting", "B1 Speaking · Từ chối khéo và hẹn giờ khác", "s15", `
clash|sự trùng lịch|There is a clash between our team meeting and my training session.|Lịch họp nhóm trùng với buổi đào tạo của tôi.|klæʃ
opening|khoảng thời gian còn trống trong lịch|I have an opening after lunch tomorrow.|Ngày mai sau bữa trưa tôi có một khoảng thời gian trống.|ˈoʊpənɪŋ
check my calendar|kiểm tra lịch của mình|Let me check my calendar before I suggest another time.|Để tôi xem lại lịch trước khi đề xuất giờ khác.|tʃɛk maɪ ˈkæləndɚ
have a prior appointment|đã có hẹn từ trước|I have a prior appointment at two, but I can meet you at four.|Tôi đã có hẹn lúc hai giờ nhưng có thể gặp bạn lúc bốn giờ.|hæv ə ˈpraɪɚ əˈpɔɪntmənt
make it to the meeting|đến dự họp được|I cannot make it to the meeting this afternoon because I have a client visit.|Chiều nay tôi không thể dự họp vì có lịch đến gặp khách hàng.|meɪk ɪt tə ðə ˈmiːtɪŋ
move it to Friday|dời việc đó sang thứ Sáu|Could we move it to Friday when both teams are free?|Mình dời sang thứ Sáu khi cả hai nhóm đều rảnh được không?|muːv ɪt tə ˈfraɪdeɪ
does that work for you|giờ hoặc phương án đó có tiện cho bạn không|I can meet at ten tomorrow. Does that work for you?|Tôi có thể gặp lúc mười giờ ngày mai. Giờ đó có tiện cho bạn không?|dʌz ðæt wɝk fər juː
get back to you|liên hệ lại để trả lời bạn|I'll check with my manager and get back to you by lunch.|Tôi sẽ hỏi quản lý rồi trả lời bạn trước bữa trưa.|ɡɛt bæk tə juː
a quick call|một cuộc gọi ngắn|Could we have a quick call instead of meeting in person today?|Hôm nay mình gọi nhanh thay cho gặp trực tiếp được không?|ə kwɪk kɔl
fit you in|thu xếp một chỗ trống trong lịch để gặp bạn|I can fit you in between two and three if that helps.|Nếu tiện cho bạn thì tôi có thể thu xếp gặp trong khoảng hai đến ba giờ.|fɪt ju ɪn
`],
  ["b1-delivery", "B1 Writing · Sắp xếp nhận hàng", "w3", `
courier|nhân viên chuyển phát|Please ask the courier to use the side entrance.|Vui lòng nhắn nhân viên chuyển phát đi vào bằng cửa bên hông.|ˈkɝiɚ
parcel|bưu kiện|The parcel contains a printer for our new office.|Bưu kiện có một máy in dành cho văn phòng mới của chúng tôi.|ˈpɑrsəl
receive the delivery|nhận hàng được giao|No one will be here to receive the delivery on Thursday morning.|Sáng thứ Năm sẽ không có ai ở đây để nhận hàng.|rɪˈsiːv ðə dɪˈlɪvəri
call ahead|gọi điện báo trước|Could the driver call ahead so we can open the gate?|Tài xế có thể gọi báo trước để chúng tôi mở cổng không?|kɔl əˈhɛd
leave it at reception|để món đồ tại quầy lễ tân|If I am in a meeting, please leave it at reception.|Nếu tôi đang họp, vui lòng để món đồ tại quầy lễ tân.|liːv ɪt æt rɪˈsɛpʃən
sign for the parcel|ký nhận bưu kiện|My colleague can sign for the parcel after two.|Đồng nghiệp của tôi có thể ký nhận bưu kiện sau hai giờ.|saɪn fər ðə ˈpɑrsəl
reschedule the delivery|dời lịch giao hàng|Could we reschedule the delivery for Friday afternoon?|Chúng ta có thể dời lịch giao hàng sang chiều thứ Sáu không?|ˌriːˈskɛdʒuːl ðə dɪˈlɪvəri
when the courier arrives|khi nhân viên chuyển phát đến|Please ring the bell when the courier arrives at our office.|Vui lòng bấm chuông khi nhân viên chuyển phát đến văn phòng chúng tôi.|wɛn ðə ˈkɝiɚ əˈraɪvz
unload the boxes|dỡ các thùng hàng xuống|There is space to unload the boxes by the back door.|Có chỗ dỡ các thùng hàng bên cửa sau.|ʌnˈloʊd ðə ˈbɑksɪz
change the drop-off time|đổi giờ giao hàng|Could you change the drop-off time to two on Friday?|Anh chị có thể đổi giờ giao hàng sang hai giờ chiều thứ Sáu không?|tʃeɪndʒ ðə ˈdrɑpˌɔf taɪm
`],
  ["b1-report", "B1 Writing · Báo tiến độ và xin thêm thời gian", "w6", `
draft|bản nháp, bản thảo|The first draft includes the sales figures for June.|Bản nháp đầu tiên đã có số liệu bán hàng tháng Sáu.|dræft
outline|dàn ý, đề cương|I have an outline of the report ready for you.|Tôi đã chuẩn bị xong đề cương báo cáo để gửi anh chị.|ˈaʊtˌlaɪn
send a draft|gửi một bản nháp|I can send a draft today while I wait for the final figures.|Tôi có thể gửi bản nháp hôm nay trong lúc chờ số liệu cuối cùng.|sɛnd ə dræft
check the figures|kiểm tra số liệu|I need another hour to check the figures with the sales team.|Tôi cần thêm một giờ để kiểm tra số liệu với nhóm kinh doanh.|tʃɛk ðə ˈfɪɡjɚz
wait for a reply|chờ phản hồi|I need to wait for a reply from our supplier before I can finish the report.|Tôi cần chờ phản hồi từ nhà cung cấp trước khi có thể hoàn thành báo cáo.|weɪt fər ə rɪˈplaɪ
by the end of the day|chậm nhất là cuối ngày|I can email the report by the end of the day.|Tôi có thể gửi báo cáo qua email chậm nhất là cuối ngày.|baɪ ði ɛnd əv ðə deɪ
in the meantime|trong thời gian chờ đó|In the meantime, I can share the charts that are ready.|Trong thời gian chờ, tôi có thể gửi trước các biểu đồ đã hoàn thành.|ɪn ðə ˈmiːnˌtaɪm
share an outline|chia sẻ một đề cương|May I share an outline now and send the full report tomorrow?|Tôi gửi đề cương trước rồi gửi báo cáo đầy đủ vào ngày mai được không?|ʃɛr ən ˈaʊtˌlaɪn
run a little late|chậm hơn dự kiến một chút|The report may run a little late because the survey closed yesterday.|Báo cáo có thể chậm một chút vì khảo sát mới kết thúc hôm qua.|rʌn ə ˈlɪtəl leɪt
a little more time|thêm một chút thời gian|Could I have a little more time to check the last page?|Tôi có thể xin thêm một chút thời gian để kiểm tra trang cuối không?|ə ˈlɪtəl mɔr taɪm
`],
  ["b1-billing", "B1 Writing · Hỏi lại giá và sửa hóa đơn", "w7", `
charge|khoản phí|There is an extra charge for delivery on our invoice.|Trên hóa đơn của chúng tôi có thêm một khoản phí giao hàng.|tʃɑrdʒ
correction|sự điều chỉnh, chỗ cần sửa|The total needs a small correction before we can pay.|Tổng số tiền cần điều chỉnh một chút trước khi chúng tôi có thể thanh toán.|kəˈrɛkʃən
the agreed price|mức giá hai bên đã thống nhất|The agreed price was fifty dollars per chair.|Giá hai bên đã chốt là năm mươi đô la mỗi chiếc ghế.|ði əˈɡriːd praɪs
charged twice|bị tính tiền hai lần|We were charged twice for the same item.|Chúng tôi bị tính tiền hai lần cho cùng một mặt hàng.|tʃɑrdʒd twaɪs
the amount due|số tiền cần thanh toán|Could you check the amount due before we pay on Friday?|Anh chị kiểm tra giúp số tiền cần thanh toán trước khi chúng tôi trả vào thứ Sáu được không?|ði əˈmaʊnt duː
remove the extra charge|bỏ khoản phí tính thêm|Please remove the extra charge for delivery because shipping was included.|Xin bỏ khoản phí giao hàng tính thêm vì giá đã bao gồm vận chuyển.|rɪˈmuːv ði ˈɛkstrə tʃɑrdʒ
make a correction|thực hiện điều chỉnh|Could you make a correction to the price on the second line?|Anh chị có thể điều chỉnh mức giá ghi ở dòng thứ hai không?|meɪk ə kəˈrɛkʃən
as shown in|như thể hiện trong|Each chair costs fifty dollars, as shown in your email.|Mỗi chiếc ghế có giá năm mươi đô la, như đã ghi trong email của anh chị.|æz ʃoʊn ɪn
send a new copy|gửi một bản mới|Please send a new copy once you have changed the total.|Vui lòng gửi một bản mới sau khi anh chị đã sửa tổng số tiền.|sɛnd ə nuː ˈkɑpi
check the unit price|kiểm tra đơn giá|Could you check the unit price against the original quote?|Anh chị có thể đối chiếu đơn giá với báo giá ban đầu không?|tʃɛk ðə ˈjuːnɪt praɪs
`]
];

export const b1Decks = sets.map(([id, label, promptId, content]) => ({
  id, label, promptId, level: "B1",
  words: content.trim().split("\n").map(line => [...line.split("|"), "B1"])
}));

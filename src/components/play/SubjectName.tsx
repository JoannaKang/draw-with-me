/**
 * 소재의 이름표 — 마스킹테이프 한 장 (scratch-loop §6.4 · §2.7 모티프 ⑤).
 *
 * 공개 순간 화면이 소재의 이름을 부르고(인사이트 2), 그 이름표는 **S5까지 따라간다**.
 * 문장을 만들지 않고 이름만 놓는다 (결정 015 / D-12 — 보간하지 않는다): "공룡이다!"는
 * 화면이 아이 대신 하는 말이고, 이름은 보호자가 읽어 줄 자리다 (PRD 4.6).
 *
 * 자리는 종이 **안** 오른쪽 띠다 — 자산이 닿지 않는 250단위(결정 050). 작품 위에 글자를
 * 얹지 않는다는 결정 043의 요구가 그 띠 안에서 지켜지고, 플랩과 「움직여 봐!」 아래에
 * 서므로 문을 가리지도 않는다. S5에서도 같은 자리이고, **작품과 함께 움직이지 않는다**
 * (§6.4 "작품에 포함되지 않는다" — 뱃지와 같은 처리).
 *
 * 신규 i18n 키는 하나도 쓰지 않는다 (§12.1 — 재사용, 새 자리).
 */
export function SubjectName({
  label,
  alt,
  arriving = false,
  beat = 'reveal',
}: {
  label: string
  alt: string
  /**
   * 지금 붙는 중인가 (§6.3 이름 박자).
   *
   * SF에서는 공개 연출의 마지막 박자에 테이프가 붙는다. S5로 따라온 이름표는 이미
   * 붙어 있는 것이라 다시 붙지 않는다 — 무대가 바뀔 때마다 이름이 새로 붙으면
   * 그것이 "다른 그림"으로 보인다.
   */
  arriving?: boolean
  /**
   * 어느 연출의 마지막 박자인가 — 공개(SF · 1.2초)인가 주인공 마무리(SR · 0.6초)인가
   * (scene-reveal §5.2).
   *
   * 두 연출은 길이가 다르므로 이름표가 붙는 시각도 다르다. 자리와 생김새는 하나이고
   * 박자만 갈린다 — 같은 이름표가 두 화면에서 다른 물건으로 보이면 안 된다.
   */
  beat?: 'reveal' | 'finish'
}) {
  const arrival = beat === 'finish' ? 'play-scene-name-in' : 'play-scratch-name-in'

  return (
    <p
      data-testid="scratch-name"
      className={`play-scratch-name ${
        arriving ? arrival : ''
      } font-display leading-tight text-ink`}
    >
      <span>{label}</span>
      <span className="text-ink-soft"> · </span>
      <span className="text-ink-soft">{alt}</span>
    </p>
  )
}

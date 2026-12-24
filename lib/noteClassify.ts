import type { NoteTag } from "./noteTags";

/**
 * 메모 자동 분류 — 연세대 laya API. 접속 정보는 환경변수 laya_url · laya_api_key.
 * 서버 전용.
 */

/**
 * laya 는 선택지 이름도 읽고 고른다. 영문 키나 긴 설명을 주면 "○○부동산 관리매물" 을
 * 거의 다 틀려서, 한글 이름과 짧은 낱말로 둔다. 고칠 때는 실제 메모로 다시 재 볼 것.
 */
const CHOICES: Record<string, { tag: NoteTag; hint: string }> = {
  부동산매물: { tag: "agency", hint: "부동산·매물·중개" },
  "실거주·소유": { tag: "resident", hint: "거주·소유" },
  동의: { tag: "consent", hint: "동의·찬성·반대" },
  연락처: { tag: "contact", hint: "전화번호" },
  지번특징: { tag: "parcel", hint: "신축·철거·쪼개기·도로·부속" },
  기타: { tag: "etc", hint: "기타" },
};

/** 고른 태그의 확률이 이보다 낮으면 찍은 것으로 보고 기타에 둔다 */
const MIN_PROBABILITY = 0.4;
const TIMEOUT_MS = 5000;

/** 전화번호는 분류에 숫자까지 필요 없으므로 가려서 보낸다 */
const maskPhone = (text: string) =>
  text.replace(/0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}/g, "[전화번호]");

/** 분류하지 못하면 null — 메모 저장까지 막지 않는다 */
export async function classifyNote(text: string): Promise<NoteTag | null> {
  const url = process.env.laya_url;
  const key = process.env.laya_api_key;
  if (!url || !key) {
    console.error("메모 자동 분류: 환경변수 laya_url · laya_api_key 가 없습니다");
    return null;
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        state: maskPhone(text),
        questions: {
          tag: {
            type: "choice",
            instructions: "메모를 분류하라",
            criteria: Object.fromEntries(Object.entries(CHOICES).map(([k, c]) => [k, c.hint])),
          },
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`laya ${res.status}`);
    const answer = (await res.json())?.answers?.tag;
    const picked = CHOICES[answer?.choice];
    if (!picked) throw new Error("laya 응답에 분류가 없습니다");
    return (answer.probabilities?.[answer.choice] ?? 0) < MIN_PROBABILITY ? "etc" : picked.tag;
  } catch (e) {
    console.error("메모 자동 분류 실패:", (e as Error).message);
    return null;
  }
}

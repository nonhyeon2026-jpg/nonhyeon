import { NOTE_COLLECTION, mongoDb } from "./mongo";
import type { NoteTag } from "./noteTags";
import type { NoteMap, NoteTagBy, ParcelNote } from "./types";

/**
 * 지번 메모 (nonhyun.notes). 지번마다 한 편, _id 는 pnu 다.
 * 명부와 따로 둔다 — 명부는 지도 색과 제출률을 정하는 값이라 자유 글을 섞지 않는다.
 * 서버 전용.
 */

/** 메모 한 편의 최대 글자 수 */
export const NOTE_MAX = 2000;

type NoteDoc = {
  _id: string;
  pnu: string;
  jibun: string;
  text: string;
  tag?: NoteTag;
  tagBy?: NoteTagBy;
  updatedAt: Date;
};

async function noteCollection() {
  return (await mongoDb()).collection<NoteDoc>(NOTE_COLLECTION);
}

const toNote = (d: NoteDoc): ParcelNote => ({
  pnu: d.pnu,
  jibun: d.jibun,
  text: d.text,
  tag: d.tag,
  tagBy: d.tagBy,
  updatedAt: d.updatedAt.toISOString(),
});

export async function readNotes(): Promise<NoteMap> {
  const docs = await (await noteCollection()).find({}).toArray();
  return Object.fromEntries(docs.map((d) => [d.pnu, toNote(d)]));
}

export async function readNote(pnu: string): Promise<ParcelNote | null> {
  const d = await (await noteCollection()).findOne({ _id: pnu });
  return d ? toNote(d) : null;
}

/** 메모를 저장한다. 비어 있으면 지우고 null 을 돌려준다 */
export async function saveNote(
  pnu: string,
  jibun: string,
  text: string,
  tag: NoteTag,
  tagBy: NoteTagBy,
): Promise<ParcelNote | null> {
  const col = await noteCollection();
  if (!text) {
    await col.deleteOne({ _id: pnu });
    return null;
  }
  const doc: NoteDoc = { _id: pnu, pnu, jibun, text, tag, tagBy, updatedAt: new Date() };
  await col.replaceOne({ _id: pnu }, doc, { upsert: true });
  return toNote(doc);
}

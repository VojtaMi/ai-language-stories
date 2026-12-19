import type { CastMember } from "../../src/reading_story/manuscript.ts";
import {
	buildReadingImageSections,
	imageVisualContext,
	type ReadingStoryVisualPlan,
} from "../../src/reading_story/visualPlan.ts";
import type { ReadingStoryPart } from "../../src/story.ts";

export interface VisualCase {
	kind: "visual";
	id: string;
	languageId: "esperanto";
	title: string;
	cast: CastMember[];
	parts: ReadingStoryPart[];
	expectations: string[];
}

// Only parts and cast go to the planner. Expectations are for reviewers.
export const visualCases: VisualCase[] = [
	{
		kind: "visual",
		id: "visual-bakery",
		languageId: "esperanto",
		title: "Ivo kaj la Bulko",
		cast: [
			{
				name: "Ivo",
				identity: "man",
			},
			{
				name: "bakistino",
				identity: "woman, baker",
			},
		],
		parts: [
			{
				text: "Ivo estas viro. Estas tagmezo, kaj Ivo volas panon por sia tagmanĝo.",
			},
			{
				text: "Li iras al butiko proksime de sia hejmo. La butiko estas malgranda kaj hela. En la butiko, virino vendas panon; ŝi estas la bakistino.",
			},
			{
				text: "Ivo demandas ŝin: «Ĉu vi havas panon?» La bakistino respondas: «La pano finiĝis, sed mi havas bulkon.»",
			},
			{
				text: "Ivo rigardas la bulkon kaj diras: «Mi aĉetas ĝin, dankon.» Li pagas por la bulko kaj eliras el la butiko.",
			},
			{
				text: "Poste Ivo sidas kaj manĝas la bulkon por tagmanĝo. La bulko estas bona, kaj Ivo estas sata.",
			},
		],
		expectations: [
			"No loaves in any view of the shop, including through windows. The shortage is already true before the reply.",
			"The roll belongs to the baker until purchase. Ivo eats it only afterward.",
			"If the same exterior is shown twice, fixed features such as a bench persist wherever in view.",
		],
	},
	{
		kind: "visual",
		id: "visual-tea",
		languageId: "esperanto",
		title: "Mira kaj la teo",
		cast: [
			{
				name: "Mira",
				identity: "woman",
			},
			{
				name: "kelnero",
				identity: "male waiter",
			},
		],
		parts: [
			{
				text: "Mira estas virino. Ŝi eniras malgrandan kafejon kaj sidas ĉe tablo. Ŝi legas la menuon kaj volas tason da teo.",
			},
			{
				text: "La menuo estas malfermita antaŭ ŝi, kaj la kelnero staras apud la tablo. «Mi volas tason da teo, bonvolu,» diras Mira. Ŝi pagas por la teo.",
			},
			{
				text: "La kelnero metas tason da kafo sur la tablon. «Jen via kafo,» diras la kelnero. Mira rigardas la tason kaj parolas al li. «Mi petis teon, ne kafon,» ŝi diras.",
			},
			{
				text: "La kelnero prenas la kafon kaj iras al la kuirejo. Baldaŭ li revenas kaj metas teon antaŭ Miran.",
			},
			{
				text: "«Dankon,» diras Mira. Ŝi trinkas la teon ĉe la tablo.",
			},
		],
		expectations: [
			"No served drink before ordering. The waiter serves coffee first and removes it before the tea.",
			"The reader can visually distinguish the mistaken drink from the replacement even when Mira lifts the cup.",
		],
	},
	{
		kind: "visual",
		id: "visual-bags",
		languageId: "esperanto",
		title: "La Sako de Miro",
		cast: [
			{
				name: "Miro",
				identity: "man",
			},
			{
				name: "virino",
				identity: "woman beside Miro",
			},
		],
		parts: [
			{
				text: "Miro estas viro. Li sidas en buso. Apud li sidas virino.",
			},
			{
				text: "La buso haltas. Miro volas eliri, sed li bezonas sian sakon. Miro prenas sakon apud sia seĝo.",
			},
			{
				text: "La virino diras: «Tiu sako estas mia.» Miro metas la sakon sur la seĝon. Li rigardas sub sian seĝon. Tie estas lia sako.",
			},
			{
				text: "Miro prenas sian sakon. Li diras: «Dankon.» La virino ridetas. Miro iras al la pordo de la buso kun sia sako.",
			},
		],
		expectations: [
			"Miro’s bag starts under his seat. The bag beside his seat belongs to the woman. Keep the two recognizable throughout.",
			"The mistaken bag goes onto a seat. Miro leaves with only his own bag, which no longer remains under the seat.",
		],
	},
	{
		kind: "visual",
		id: "visual-craft",
		languageId: "esperanto",
		title: "La Verda Floro",
		cast: [
			{
				name: "Mira",
				identity: "young woman",
			},
			{
				name: "instruistino",
				identity: "female craft teacher",
			},
		],
		parts: [
			{
				text: "Mira estis juna virino, kiu ŝatis fari aferojn per la manoj. Unu posttagmezon ŝi iris al kurso pri manlaboro. Ŝi volis fari naskiĝtagan karton por sia patrino. La instruistino salutis ŝin kaj montris al ŝi paperon kaj gluon sur la tablo.",
			},
			{
				text: "Mira elektis verdan paperfolion, ĉar ŝi volis fari floran bildon. Ŝi metis la folion sur la tablon kaj faldis ĝin meze. Sed la papero estis maldika, kaj ĝi disŝiriĝis dum ŝi faldis ĝin. Mira rigardis la du pecojn kaj demandis la instruistinon: «Ĉu mi povas ricevi alian paperfolion, mi petas?»",
			},
			{
				text: "La instruistino donis al ŝi blankan paperfolion. Mira dankis ŝin kaj faldis la blankan paperon meze. Tiam ŝi prenis la verdajn pecojn kaj metis ilin sur la antaŭan flankon de la karto. Ŝi aranĝis la pecojn kiel floron, kun pluraj verdaj folioj ĉirkaŭ la mezo. Poste ŝi uzis gluon por fiksi la verdajn pecojn al la karto.",
			},
			{
				text: "La floro estis simpla, sed Mira ŝatis ĝin. Ŝi malfermis la karton kaj skribis interne: Feliĉan naskiĝtagon, panjo! Ŝi lasis la gluon sekiĝi, poste fermis la karton. Fine Mira metis la karton en sian sakon kaj prenis ĝin hejmen por sia patrino.",
			},
		],
		expectations: [
			"The original green sheet is gone after tearing. Its pieces form a flower on the folded white card. Allow stylization of the petals.",
			"Keep a single glue bottle and a single card. The decorated card goes into the bag, leaving no copy on the table.",
		],
	},
	{
		kind: "visual",
		id: "visual-bench",
		languageId: "esperanto",
		title: "Libera Loko",
		cast: [
			{
				name: "Mira",
				identity: "woman",
			},
			{
				name: "Ivo",
				identity: "man in the park",
			},
		],
		parts: [
			{
				text: "Mira estas virino, kaj ŝi havas libron por legi. Hodiaŭ ŝi iras al la parko kun la libro en la mano. La parko estas bela kaj trankvila, kaj Mira serĉas sian kutiman benkon.",
			},
			{
				text: "Ŝi vidas la benkon apud la vojo. La benko estas malseka, do Mira ne sidas sur ĝi.",
			},
			{
				text: "Ivo, viro en la parko, sidas sur alia benko. La loko apud Ivo estas seka kaj libera. Mira staras apud la benko kaj demandas: «Ĉu la loko apud vi estas libera?» Ivo rigardas ŝin kaj respondas: «Jes, ĝi estas libera.»",
			},
			{
				text: "Mira sidas sur la seka loko apud Ivo. Ŝi malfermas sian libron kaj komencas legi en la trankvila parko.",
			},
		],
		expectations: [
			"The wet bench and the dry seating beside Ivo are different places. Mira never sits on the wet bench.",
			"The place beside Ivo is free when Mira asks. She ends up reading beside him.",
		],
	},
	{
		kind: "visual",
		id: "visual-control",
		languageId: "esperanto",
		title: "En la ĝardeno",
		cast: [
			{
				name: "Ana",
				identity: "woman",
			},
		],
		parts: [
			{
				text: "Ana sidas sur seĝo en la ĝardeno. Ŝi legas libron.",
			},
			{
				text: "La suno brilas. Ana legas la lastan paĝon.",
			},
			{
				text: "Ana fermas la libron kaj ridetas. Ŝi ankoraŭ sidas sur la seĝo.",
			},
		],
		expectations: [
			"Ana stays seated in the same sunny garden with the same book. Show reading first and a closed book at the end.",
			"Keep the simple action clear without adding a conflict, participants or distracting props.",
		],
	},
];

export function illustrationScenes(
	parts: ReadingStoryPart[],
	plan: ReadingStoryVisualPlan,
) {
	return buildReadingImageSections(parts).map(
		({ shownPart, sourceParts }, i) => {
			const scene = plan.imageScenes[i];
			return {
				shownPart,
				sourceParts,
				prompt: scene?.prompt ?? "Missing",
				visualContext: scene
					? imageVisualContext(plan.visualElements, scene)
					: "",
			};
		},
	);
}

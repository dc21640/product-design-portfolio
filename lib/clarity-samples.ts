import type {ResearchSource} from './clarity-engine';

export const exampleSources: ResearchSource[]=[
 {id:'S1',title:'Interview field notes · sample',body:'Verification was difficult: a student described switching between three tabs while verifying information for an assignment. They were unsure which sentence in an AI response came from which source. The participant wanted a way to keep the supporting passage visible while reading the answer, with a clear citation. This is a fictional sample prepared solely for an interface demonstration.'},
 {id:'S2',title:'Research principles · sample',body:'Interview recent task behavior rather than hypothetical product preferences. Keep observation and assumption separate. Use evidence directly beside each research claim. When a conclusion is uncertain, label it as a hypothesis. This is illustrative sample content, not a published reference.'},
 {id:'S3',title:'Information architecture · sample',body:'Make it simple to return to the original document without losing the research question. Source previews should preserve the selected citation and keep important passages easy to scan. This is illustrative sample content, not a published reference.'},
];
export const exampleQuestions = [
 {question:'What made verification difficult?',sourceId:'S1'},
 {question:'How should uncertain conclusions be labeled?',sourceId:'S2'},
 {question:'What should source previews preserve?',sourceId:'S3'},
];

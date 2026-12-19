/* 人物どうしの線の出典(2026/12/19追加・足すだけ)。
 * 出典のページを実際に開いて、そこに書いてあることだけを入れる。
 * 同じグループに入っている人どうしは、その出典に「ともに名前が載っている」線として扱う。
 * 人物ページで、相手との線に「公式で確認」の印と出典リンクが付き、ヘッダーに割合が出る。 */
const PERSONSRC_DS={
  oa2015:['OpenAI公式「Introducing OpenAI」(2015/12/11)','https://openai.com/index/introducing-openai/']
};
const PERSONSRC_GROUPS=[{k:'an2021',d:'2026/12/19',n:'Anthropicの資金調達の公式発表(2021/5/28)に「きょうだいのDario Amodei(CEO)とDaniela Amodei(社長)が率いる」と書かれています',names:['Dario Amodei','Daniela Amodei']},
  {k:'oa2015',d:'2026/12/19',n:'OpenAIの設立の公式発表(2015/12/11)に、ともに名前が載っています(共同議長・CTO・研究責任者・創設メンバー・出資者)',
   names:['Sam Altman','Elon Musk','Greg Brockman','Ilya Sutskever','Andrej Karpathy','John Schulman','Wojciech Zaremba','Durk Kingma','Reid Hoffman','Jessica Livingston','Peter Thiel']}
];
function personSrcOf(a,b){
  if(typeof PERSONSRC_GROUPS==='undefined'||a===b)return null;
  for(const g of PERSONSRC_GROUPS){if(g.names.includes(a)&&g.names.includes(b))return {k:g.k,n:g.n,d:g.d,ds:PERSONSRC_DS[g.k]}}
  return null;
}

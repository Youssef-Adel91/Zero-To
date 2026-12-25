import type { Metadata } from 'next'
import Link from 'next/link'
import { Icon, Logo, Mark, type IconName } from '@/components/zt/icons'
import { Chip, Ring } from '@/components/zt/ui'
import '@/app/zt.css'

export const metadata: Metadata = {
  title: { absolute: 'زيرو تو: اعرف فكرتك تستاهل قبل ما تبنيها' },
  description: 'برنامج ٤ أسابيع لأصحاب الأفكار، بمراجعة فردية كل أسبوع وقرار مكتوب في الآخر. البوابة ببلاش.',
}

const CARDS: [IconName, string, string, string][] = [
  ['lock', 'بوابة بترفض', 'قبل ما تدفع، بتعمل موديول صفر وتجاوب خمس أسئلة مكتوبة. لو لسه بدري بنقولك «لسه»، ومعاها رقم البند وإزاي تعيده.', 'لو لسه بدري بنقولك «لسه»، ومعاها رقم البند وإزاي تعيده.'],
  ['eye', 'مراجعة فردية كل أسبوع', 'مدرب بيقرا شغلك على فكرتك أنت، مش تمرين عام. المساعد بيسأل، والقرار للمدرب.', 'مدرب بيقرا شغلك أنت. المساعد بيسأل، والقرار للمدرب.'],
  ['memo', 'قرار مكتوب قبل البناء', 'في الآخر مذكرة فيها: ابني معانا، أو ابني لوحدك، أو وقّف. والدليل، والشرط اللي لو حصل القرار يتغيّر.', 'ابني معانا، أو ابني لوحدك، أو وقّف. ومعاه الدليل.'],
]

const STATIONS = [
  ['١', 'البوابة', 'ببلاش، ساعتين تلاتة', 'موديول صفر: صفحة الفكرة، وخمس محادثات «آخر مرة» مع ناس حقيقيين، وخمس أسئلة مكتوبة. النتيجة: يدخل، أو مكالمة، أو لسه.'],
  ['٢', 'أربع أسابيع', 'مهمة ومراجعة ومذكرة كل أسبوع', 'السوق، العرض، الوصول، والتكنولوجيا والقرار. كل أسبوع مدرب بيقرا شغلك ويرد عليه كتابة.'],
  ['٣', 'القرار', 'مذكرة نهائية', 'ابني معانا، أو ابني لوحدك، أو وقّف. ومعاها الدليل، والرقم اللي لو اتغيّر يغيّر القرار.'],
]

const OUTCOMES: ['ok' | 'warn' | undefined, string, string, string][] = [
  ['ok', 'ابني معانا', 'الدليل كفاية والبناء معانا منطقي', 'تدخل المسار المتقدم: متابعة، وفرق تقنية وتسويق وقانون بالمشروع.'],
  [undefined, 'ابني لوحدك', 'الدليل كفاية وأنت قادر تكمل', 'بتمشي بخطة البناء، ومعاك المجتمع والعيادة الشهرية.'],
  ['warn', 'وقّف', 'الدليل قال لأ، لحد دلوقتي', 'بتعرف ليه، وإيه الرقم اللي لو اتغيّر ترجع تجرّب.'],
]

export default function Home() {
  const corners = [['الأسبوع ١', 'السوق: المشكلة موجودة؟'], ['الأسبوع ٤', 'القرار: ابني أو وقّف']]
  const below = [['الأسبوع ٢', 'العرض والقيمة'], ['الأسبوع ٣', 'الوصول والالتزام']]
  const corner = ([week, what]: string[], i: number) => (
    <div key={week} className="desk" style={{ justifySelf: i ? 'end' : 'start' }}>
      <div className="small teal">{week}</div><div style={{ fontSize: 14 }}>{what}</div>
    </div>
  )
  return (
    <div className="zt landing" dir="rtl" lang="ar">
      <div className="night">
        <header className="wrap nav">
          <div className="row l" style={{ gap: 28 }}>
            <Logo width={112} />
            <a className="link desk" href="#program">البرنامج</a>
            <a className="link desk" href="#gate">البوابة</a>
            <a className="link desk" href="#outcome">أسئلة</a>
          </div>
          <div className="row">
            <Link href="/login" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', fontWeight: 600, fontSize: 15 }}>دخول</Link>
            <Link href="/start" className="btn signal sm desk">ابدأ البوابة</Link>
          </div>
        </header>
        <div className="wrap hero">
          <div className="stack l" style={{ alignItems: 'flex-start' }}>
            <Chip tone="ok">برنامج ٤ أسابيع لأصحاب الأفكار</Chip>
            <h1>اعرف فكرتك<br />تستاهل<br />قبل ما تبنيها.</h1>
            <p className="lead">أربع أسابيع على فكرتك أنت، بمراجعة فردية كل أسبوع، وفي الآخر قرار مكتوب: ابني معانا، أو ابني لوحدك، أو وقّف. ومعاه الدليل اللي اتبنى عليه.</p>
            <div className="row" style={{ alignSelf: 'stretch' }}>
              <Link href="/start" className="btn signal">ابدأ البوابة المجانية <Icon name="forward" size={18} /></Link>
              <a href="#program" className="btn desk" style={{ background: 'none', borderColor: '#fbf6f11f', color: '#fbf6f1' }}>شوف إزاي بيشتغل</a>
            </div>
            <p className="small muted row" style={{ gap: 8 }}>البوابة ببلاش، ومش كل اللي بيقدّم بيدخل. <Icon name="lock" size={15} /></p>
          </div>
          <div className="heroring">
            {corners.map(corner)}
            <Ring size={220} done={1} onDark><div className="small muted">أنت هنا</div><h2>البوابة</h2></Ring>
            {below.map(corner)}
          </div>
        </div>
      </div>

      <section id="gate">
        <div className="wrap">
          <h2>ده مش كورس.</h2>
          <p className="lead" style={{ marginTop: 8 }}>الكورس بياخد أي حد بيدفع ويديله محتوى. إحنا بنختار، وبنقرا شغلك على فكرتك، وبنطلّعك بقرار.</p>
          <div className="three">
            {CARDS.map(([icon, title, long, short]) => (
              <div key={title} className="card stack s">
                <span className="iconbox"><Icon name={icon} /></span>
                <h3 style={{ marginTop: 12 }}>{title}</h3>
                <p className="callout muted desk">{long}</p>
                <p className="callout muted mob">{short}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="program" className="desk" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <h2 style={{ fontSize: 26 }}>إزاي بيمشي</h2>
          <p className="muted">ثلاث محطات. كل واحدة بتخلص بحاجة مكتوبة في إيدك.</p>
          <div className="three">
            {STATIONS.map(([n, title, sub, text]) => (
              <div key={n} className="station stack s">
                <div className="row"><span className="num">{n}</span><span className="line" /></div>
                <h2 style={{ fontSize: 21 }}>{title}</h2>
                <p className="small teal">{sub}</p>
                <p className="callout muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="outcome" className="night desk">
        <div className="wrap">
          <h2>المخرج قرار، مش تطبيق.</h2>
          <p className="lead" style={{ marginTop: 8 }}>«وقّف» نتيجة ناجحة لو وفّرت عليك سنة وفلوس. القرار بيتكتب بالدليل، مش بالحماس.</p>
          <div className="three">
            {OUTCOMES.map(([tone, chip, title, text]) => (
              <div key={chip} className="outcome stack s" style={{ alignItems: 'flex-start' }}>
                <Chip tone={tone}>{chip}</Chip>
                <h3>{title}</h3>
                <p className="callout muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="wrap stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <span className="desk" style={{ color: 'var(--ring)' }}><Mark size={48} /></span>
          <h2 style={{ fontSize: 26 }}>ابدأ بالبوابة. هي نفسها أول اختبار لفكرتك.</h2>
          <p className="muted desk">مش هنطلب منك فلوس قبل ما نعرف إن فكرتك جاهزة.</p>
          <Link href="/start" className="btn">ابدأ البوابة المجانية <Icon name="forward" size={18} /></Link>
        </div>
      </section>

      <footer className="wrap row between desk" style={{ borderTop: '1px solid var(--sep)', paddingTop: 20, paddingBottom: 24 }}>
        <div className="row" style={{ gap: 24 }}><Logo width={100} /></div>
        <span className="small muted">من VentureSmith</span>
      </footer>
    </div>
  )
}

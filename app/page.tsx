import type { Metadata } from 'next'
import Link from 'next/link'
import { Page, Ring } from '@/components/zt/ui'
import { WEEKS } from '@/lib/zt/program'

export const metadata: Metadata = {
  title: { absolute: 'زيرو تو: من فكرة لقرار مكتوب' },
  description: 'أربع أسابيع تختبر فيهم فكرتك في السوق، وتطلع بقرار مكتوب ودليل. التقييم الأول مجاني.',
}

export default function Home() {
  return (
    <Page links={[['/login', 'دخول']]}>
      <div className="stack gap-l">
        <section className="night hero">
          <div className="stack">
            <h1>قبل ما تبني، اعرف لو حد هيدفع.</h1>
            <p className="muted">أربع أسابيع بتكلّم فيهم السوق بنفسك، ومعاك مدرب ومساعد آلي عارف نقط ضعفك. في الآخر قرار مكتوب ودليل وراه.</p>
            <div className="row">
              <Link href="/journey/gate" className="btn">ابدأ التقييم المجاني</Link>
              <a href="#weeks" className="btn quiet">إيه اللي بيحصل؟</a>
            </div>
          </div>
          <div style={{ justifySelf: 'center' }}><Ring size={260} done={4} dot={4} onDark /></div>
        </section>

        <section className="stack">
          <h2>التقييم المجاني: عشر بنود</h2>
          <div className="cols">
            <div className="card stack gap-s"><h3>٥ محادثات «آخر مرة»</h3><p className="muted">تكلّم خمسة حصلتلهم المشكلة، وتكتب إيه حصل وكلامهم بالحرف.</p></div>
            <div className="card stack gap-s"><h3>٥ أسئلة مكتوبة</h3><p className="muted">المشكلة، وإزاي توصلهم، وامتى توقّف، ومين هيدفع، وعايز تطلع بإيه.</p></div>
            <div className="card stack gap-s"><h3>رد بنقط الإصلاح</h3><p className="muted">النظام بيعلّم على كل بند، ومؤسس بيأكد. لو لسه، بتعرف أنهي بند وإزاي تعيده.</p></div>
          </div>
        </section>

        <section className="stack" id="weeks">
          <h2>الأربع أسابيع</h2>
          <div className="list">
            {WEEKS.map((w) => (
              <div key={w.n}>
                <div className="row"><Ring size={36} done={w.n} dot={w.n} /><div><h3>{w.question}</h3><p className="muted small">{w.session}</p></div></div>
              </div>
            ))}
          </div>
        </section>

        <section className="stack">
          <h2>القرار في الآخر واحد من تلاتة</h2>
          <div className="cols">
            <div className="card stack gap-s"><h3>ابني معانا</h3><p className="muted">الدليل عدّى شرطك وفيه التزام مدفوع. بتاخد ورقة بناء وعرض على أول بند.</p></div>
            <div className="card stack gap-s"><h3>ابني لوحدك</h3><p className="muted">الدليل عدّى. بتاخد ورقة البناء وتكمّل بطريقتك.</p></div>
            <div className="card stack gap-s"><h3>وقّف</h3><p className="muted">بتعرف ليه قبل ما تصرف على البناء، وتقدر ترجع بفكرة جديدة.</p></div>
          </div>
          <p className="muted">مش كورس، ومخرج البرنامج مش تطبيق. المخرج قرار تقدر تدافع عنه.</p>
        </section>
      </div>
    </Page>
  )
}

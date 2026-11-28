

import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowUpRight,
  Headset,
  MessageCircle,
  Mail,
  LifeBuoy,
  ShieldCheck,
  Clock,
} from 'lucide-react'

// ======================================================
// TAARIFA ZA MAWASILIANO
// ======================================================

const whatsappContacts = [
  {
    name: 'Msaada wa WhatsApp 1',
    number: '+255 742 5786 91',
    whatsapp: '255742578691',
  },
  {
    name: 'Msaada wa WhatsApp 2',
    number: '+255 744 198 426',
    whatsapp: '255744198426',
  },
  {
    name: 'Msaada wa WhatsApp 3',
    number: '0687935279',
    whatsapp: '255687935279',
  },
]

const supportEmail = 'mazaraedward@gmail.com'

// ======================================================
// UKURASA WA MSAADA
// ======================================================

export default function Support() {
  const navigate = useNavigate()

  // Kufungua WhatsApp
  const openWhatsApp = (number: string) => {
    const message = encodeURIComponent(
      'Habari, ninahitaji msaada kuhusu matumizi ya mfumo. Tafadhali nisaidie.'
    )

    window.open(
      `https://wa.me/${number}?text=${message}`,
      '_blank',
      'noopener,noreferrer'
    )
  }

  // Kufungua barua pepe
  const openEmail = () => {
    window.location.href =
      `mailto:${supportEmail}?subject=${encodeURIComponent('Ombi la Msaada')}&body=${encodeURIComponent('Habari, ninahitaji msaada. Tafadhali nisaidie.')}`
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">

      <div className="mx-auto max-w-5xl">

        {/* KITufe CHA KURUDI KWENYE LOGIN */}
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="mb-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-blue-600 hover:shadow-sm"
        >
          <ArrowLeft size={19} />
          Rudi kwenye Kuingia
        </button>

        {/* SEHEMU YA UTANGULIZI */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 px-6 py-12 text-white shadow-xl sm:px-10">

          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />

          <div className="absolute -bottom-20 right-32 h-56 w-56 rounded-full bg-white/5" />

          <div className="relative z-10 max-w-2xl">

            <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <Headset size={30} />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Tuko Hapa Kukusaidia!
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-blue-100 sm:text-base">
              Una swali, unahitaji msaada au unakumbana na changamoto
              unapotumia mfumo? Timu yetu ya huduma kwa wateja iko tayari
              kukusaidia. Wasiliana nasi kupitia WhatsApp au barua pepe.
            </p>

          </div>
        </div>

        {/* MAWASILIANO KUPITIA WHATSAPP */}
        <section className="mt-10">

          <div className="mb-6">

            <h2 className="text-2xl font-bold text-slate-800">
              Wasiliana Nasi Kupitia WhatsApp
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Chagua namba yoyote hapa chini ili kuanza mazungumzo
              moja kwa moja kupitia WhatsApp.
            </p>

          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">

            {whatsappContacts.map((contact) => (
              <button
                key={contact.whatsapp}
                type="button"
                onClick={() => openWhatsApp(contact.whatsapp)}
                className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-green-300 hover:shadow-lg"
              >

                <div className="flex items-center justify-between">

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-600 transition group-hover:bg-green-600 group-hover:text-white">
                    <MessageCircle size={25} />
                  </div>

                  <ArrowUpRight
                    size={20}
                    className="text-slate-400 transition group-hover:text-green-600"
                  />

                </div>

                <h3 className="mt-5 font-bold text-slate-800">
                  {contact.name}
                </h3>

                <p className="mt-2 text-lg font-semibold text-green-600">
                  {contact.number}
                </p>

                <div className="mt-5 inline-flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700">
                  <MessageCircle size={15} />
                  Fungua WhatsApp
                </div>

              </button>
            ))}

          </div>
        </section>

        {/* MAWASILIANO KUPITIA BARUA PEPE */}
        <section className="mt-10">

          <h2 className="text-2xl font-bold text-slate-800">
            Msaada Kupitia Barua Pepe
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Unaweza pia kututumia ujumbe kupitia anuani yetu ya barua pepe.
          </p>

          <button
            type="button"
            onClick={openEmail}
            className="group mt-5 flex w-full flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-blue-300 hover:shadow-lg sm:flex-row sm:items-center sm:justify-between"
          >

            <div className="flex items-center gap-4">

              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <Mail size={27} />
              </div>

              <div>

                <h3 className="font-bold text-slate-800">
                  Tutumie Barua Pepe
                </h3>

                <p className="mt-1 break-all text-sm font-medium text-blue-600">
                  {supportEmail}
                </p>

              </div>

            </div>

            <div className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600">
              Tuma Barua Pepe
              <ArrowUpRight size={18} />
            </div>

          </button>
        </section>

        {/* TAARIFA ZA HUDUMA */}
        <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {/* HUDUMA KWA WATEJA */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">

            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <LifeBuoy size={23} />
            </div>

            <h3 className="font-bold text-slate-800">
              Huduma kwa Wateja
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Wasiliana na timu yetu kila unapohitaji msaada
              kuhusu matumizi ya mfumo.
            </p>

          </div>

          {/* MSAADA WA KUAMINIKA */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">

            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-600">
              <ShieldCheck size={23} />
            </div>

            <h3 className="font-bold text-slate-800">
              Msaada wa Kuaminika
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Tumejizatiti kukusaidia kutatua changamoto
              unazokutana nazo unapotumia mfumo.
            </p>

          </div>

          {/* TAARIFA ZA MAWASILIANO */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">

            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <Clock size={23} />
            </div>

            <h3 className="font-bold text-slate-800">
              Taarifa za Mawasiliano
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Unaweza kutufikia kupitia namba za WhatsApp
              au anuani yetu ya barua pepe.
            </p>

          </div>

        </section>

        {/* SEHEMU YA CHINI */}
        <footer className="mt-12 border-t border-slate-200 py-6 text-center">

          <p className="text-sm text-slate-500">
            Unahitaji msaada? Timu yetu iko tayari kukuhudumia.
          </p>

          <p className="mt-2 text-xs text-slate-400">
            © {new Date().getFullYear()} SmartShop. Haki zote zimehifadhiwa.
          </p>

        </footer>

      </div>
    </div>
  )
}

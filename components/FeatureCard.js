export default function FeatureCard({icon,title,desc}){
  return(
    <div className="p-7 rounded-3xl bg-white/5 border border-white/10 hover:border-purple-500/40 transition-all">
      <div className="text-5xl mb-5">{icon}</div>
      <h3 className="text-2xl font-bold mb-3">{title}</h3>
      <p className="text-gray-400 leading-7">{desc}</p>
    </div>
  )
}
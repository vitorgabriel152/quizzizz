import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import ProgressBar from '../components/ProgressBar'
import Timer from '../components/Timer'
import OptionButton from '../components/OptionButton'
import Feedback from '../components/Feedback'
import { QUESTION_BANK } from '../data/questions'

function shuffle(arr){ 
  const a=[...arr]; 
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1)); 
    [a[i],a[j]]=[a[j],a[i]] 
  } 
  return a 
}

export default function Play(){
  const navigate = useNavigate()
  const questions = useMemo(()=> QUESTION_BANK.map(q=>({...q, options: shuffle(q.options)})), [])
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [score, setScore] = useState(0)
  const [timer, setTimer] = useState(30)
  const [skipAnim, setSkipAnim] = useState(false)
  const [direction, setDirection] = useState(1)

  const current = questions[idx]
  const picked = answers[current?.id]
  const correctOpt = current?.options.find(o=>o.correct)
  const isCorrect = picked && picked === correctOpt?.id

  useEffect(()=>{ setTimer(30) }, [idx])
  useEffect(()=>{ if(timer<=0){ next() } }, [timer])

  useEffect(()=>{
    function onKey(e){
      if(e.key==='ArrowRight'){
        setSkipAnim(true)
        if(picked){ next() }
        setTimeout(()=> setSkipAnim(false), 300)
      }
    }
    window.addEventListener('keydown', onKey)
    return ()=> window.removeEventListener('keydown', onKey)
  }, [picked])

  function selectOption(optId){
    if(!current) return
    if(answers[current.id]) return
    const isRight = current.options.find(o=>o.id===optId)?.correct
    setAnswers(prev=>({...prev, [current.id]: optId}))
    if(isRight){ setScore(s=> s + 1000) }
    try{ new Audio(isRight? '/correct.mp3' : '/wrong.mp3').play() }catch{}
  }

  function next(){
    if(idx < questions.length - 1){ setDirection(1); setIdx(i=> i+1) }
    else {
      navigate('/results', { state: { score, questions, answers } })
    }
  }

  const slide = { initial:(d)=>({ x: d*60, opacity:0 }), animate:{ x:0, opacity:1 }, exit:(d)=>({ x:-d*60, opacity:0 }) }
  const transition = { duration: skipAnim? 0 : .35, ease: 'easeOut' }

  if(!current) return null

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Quiz — Matemática (EM)</h1>
          <p className="text-gray-600 text-sm">Questão {idx+1} de {questions.length}</p>
        </div>
        <Timer seconds={timer} onTick={setTimer} onEnd={()=>{}} />
      </div>

      <ProgressBar value={idx} max={questions.length-1} />

      <AnimatePresence mode="popLayout" custom={direction}>
        <motion.div key={current.id} custom={direction} variants={slide} initial="initial" animate="animate" exit="exit" transition={transition}>
          <div className="card p-6">
            <div className="text-lg font-medium mb-4">{current.prompt}</div>
            <div className="grid gap-3">
              {current.options.map(opt=>{
                const pickedThis = picked === opt.id
                const state = picked ? (opt.correct ? 'right' : pickedThis ? 'wrong' : 'idle') : 'idle'
                return (
                  <OptionButton key={opt.id} label={opt.id} text={opt.text} state={state} disabled={!!picked} onClick={()=> selectOption(opt.id)} />
                )
              })}
            </div>

            {picked && (
              <Feedback correct={isCorrect} explanation={current.explanation} correctText={correctOpt?.text} />
            )}

            <div className="mt-4 flex justify-between items-center">
              <div className="text-sm text-gray-600">Pontuação: <span className="font-semibold">{score}</span></div>
              <button onClick={next} className="btn btn-primary">Próxima →</button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

    </div>
  )
}

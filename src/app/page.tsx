"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { 
  Copy, Download, Upload, ShieldCheck, Users, UserPlus,
  ChevronDown, Check, Coins, TrendingDown, TrendingUp, Calendar, AlertCircle, Megaphone, Info, Box, RefreshCcw, CheckCheck, Edit2, Plus, Minus
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";

const DEFAULT_MEMBERS = [
  "노충환", "임동욱", "김준관", "박세호", "이예림", "이예진", "원치현", "정제석", "홍영준", "이정진", 
  "김지웅", "김용민", "장재혁", "김명진", "이재용", "김우혁", "송민지", "임유빈", "김도연", "홍순규", 
  "고완기", "권소현", "김승현", "김채영", "양예지", "신승훈", "정수연", "박근형", "김민지", "김지원", 
  "조재훈", "김민선", "이수원", "박지혜", "김수진", "김동휘", "김상윤", "신민섭", "강이안", "윤태성", 
  "최민성", "오수정", "박서연", "김동현", "이상림", "신선아"
];

const MALE_MEMBERS = [
  "노충환", "임동욱", "김준관", "박세호", "원치현", "정제석", "홍영준", "이정진", 
  "김지웅", "김용민", "장재혁", "이재용", "김우혁", "홍순규", "고완기", "신승훈", 
  "조재훈", "이수원", "김동휘", "김상윤", "신민섭", "윤태성", "최민성", "김동현"
];

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const YEARS = [2024, 2025, 2026, 2027, 2028];

type PaymentStatus = "UNPAID" | "PAID" | "EXEMPT";
type MemberStatus = "ACTIVE" | "WARNING" | "DORMANT";
type Expense = { id: string; date: string; description: string; amount: number; };
type PromoChannel = { name: string; assignee: string; done: boolean; };

type ShuttleLog = {
  id: string;
  type: "RESTOCK" | "DISTRIBUTE";
  date: string;
  amount: number; // Currently held by the member/record
  givenAmount?: number; // Total ever given from the bag for this record
  toMember?: string;
};

const PROMO_CHANNELS = ["블라인드", "당근마켓", "네이버카페", "프립", "인스타그램", "오픈카톡방"];
const PROMO_ASSIGNEES = ["승훈", "완기", "도연", "예지", "재혁", "재용"];

export default function Dashboard() {
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const currentPeriod = `${selectedYear}-${selectedMonth}`;

  const [members, setMembers] = useState<string[]>([]);
  const [memberGenders, setMemberGenders] = useState<Record<string, "M" | "F">>({});
  const [payments, setPayments] = useState<Record<string, Record<string, PaymentStatus>>>({});
  const [memberStatuses, setMemberStatuses] = useState<Record<string, MemberStatus>>({});
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [promos, setPromos] = useState<PromoChannel[]>([]);
  const [shuttleLogs, setShuttleLogs] = useState<ShuttleLog[]>([]);
  
  const [baseBalance, setBaseBalance] = useState<number>(0);
  const [draftBaseBalance, setDraftBaseBalance] = useState<number>(0);
  
  const [isLoaded, setIsLoaded] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newExpense, setNewExpense] = useState({ date: new Date().toISOString().split('T')[0], description: "", amount: "" });
  const [showExpenseDialog, setShowExpenseDialog] = useState(false);

  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberGender, setNewMemberGender] = useState<"M" | "F">("M");
  const [genderFilter, setGenderFilter] = useState<"ALL" | "M" | "F">("ALL");

  const [showBaseBalanceDiag, setShowBaseBalanceDiag] = useState(false);
  const [showRestockDialog, setShowRestockDialog] = useState(false);
  const [showDistDialog, setShowDistDialog] = useState(false);
  const [shuttleInput, setShuttleInput] = useState({ date: new Date().toISOString().split('T')[0], amount: 0, toMember: "" });

  useEffect(() => {
    const savedMembers = localStorage.getItem("songbedong_members");
    const savedGenders = localStorage.getItem("songbedong_genders");
    const savedPayments = localStorage.getItem("songbedong_payments");
    const savedStatuses = localStorage.getItem("songbedong_statuses");
    const savedExpenses = localStorage.getItem("songbedong_expenses");
    const savedPromos = localStorage.getItem("songbedong_promos");
    const savedShuttle = localStorage.getItem("songbedong_shuttle");
    const savedBaseBalance = localStorage.getItem("songbedong_base_balance");

    if (savedMembers) {
      setMembers(JSON.parse(savedMembers));
    } else {
      setMembers(DEFAULT_MEMBERS);
    }

    if (savedGenders) {
      setMemberGenders(JSON.parse(savedGenders));
    } else {
      const initialGenders: Record<string, "M" | "F"> = {};
      DEFAULT_MEMBERS.forEach(m => {
        initialGenders[m] = MALE_MEMBERS.includes(m) ? "M" : "F";
      });
      setMemberGenders(initialGenders);
    }

    if (savedBaseBalance) setBaseBalance(Number(savedBaseBalance));

    if (savedPayments) {
      try { 
        const p = JSON.parse(savedPayments); 
        const newP: Record<string, Record<string, PaymentStatus>> = {};
        for(const [k, v] of Object.entries(p)) {
          if(k.includes("-")) newP[k] = v as any;
          else newP[`2026-${k}`] = v as any; // Legacy format migration
        }
        setPayments(newP);
      } catch (e) {}
    } else {
      setPayments({});
    }

    if (savedStatuses) {
      setMemberStatuses(JSON.parse(savedStatuses));
    } else {
      const initialStatuses: Record<string, MemberStatus> = {};
      DEFAULT_MEMBERS.forEach(m => {
        initialStatuses[m] = ["김승현", "김지원", "김수진"].includes(m) ? "DORMANT" : "ACTIVE";
      });
      setMemberStatuses(initialStatuses);
    }

    if (savedExpenses) setExpenses(JSON.parse(savedExpenses));

    if (savedPromos) {
      setPromos(JSON.parse(savedPromos));
    } else {
      setPromos(PROMO_CHANNELS.map((name, i) => ({ name, assignee: PROMO_ASSIGNEES[i % PROMO_ASSIGNEES.length], done: false })));
    }

    if (savedShuttle) {
      try {
        const parsed = JSON.parse(savedShuttle).map((l: any) => ({
          ...l, amount: l.amount !== undefined ? l.amount : (l.amountTubes || 0)
        }));
        setShuttleLogs(parsed);
      } catch(e) {}
    }

    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("songbedong_members", JSON.stringify(members));
      localStorage.setItem("songbedong_genders", JSON.stringify(memberGenders));
      localStorage.setItem("songbedong_payments", JSON.stringify(payments));
      localStorage.setItem("songbedong_statuses", JSON.stringify(memberStatuses));
      localStorage.setItem("songbedong_expenses", JSON.stringify(expenses));
      localStorage.setItem("songbedong_promos", JSON.stringify(promos));
      localStorage.setItem("songbedong_shuttle", JSON.stringify(shuttleLogs));
      localStorage.setItem("songbedong_base_balance", baseBalance.toString());
    }
  }, [members, memberGenders, payments, memberStatuses, expenses, promos, shuttleLogs, baseBalance, isLoaded]);

  const addMember = () => {
    const name = newMemberName.trim();
    if (!name) return toast.error("이름을 입력하세요.");
    if (members.includes(name)) return toast.error("이미 존재하는 이름입니다.");
    setMembers(prev => [...prev, name]);
    setMemberGenders(prev => ({ ...prev, [name]: newMemberGender }));
    setMemberStatuses(prev => ({ ...prev, [name]: "ACTIVE" }));
    setNewMemberName("");
    setNewMemberGender("M");
    setShowAddMember(false);
    toast.success(`${name} 회원이 등록되었습니다.`);
  };

  const deleteMember = (name: string) => {
    if (window.confirm(`'${name}' 회원을 명단에서 완전히 삭제하시겠습니까? 관련 데이터는 유지되지만 목록에서 사라집니다.`)) {
      setMembers(prev => prev.filter(m => m !== name));
      toast.success("회원이 삭제되었습니다.");
    }
  };

  const updatePaymentStatus = (member: string, status: PaymentStatus) => {
    setPayments(prev => ({ ...prev, [currentPeriod]: { ...(prev[currentPeriod] || {}), [member]: status } }));
  };

  const updateMemberStatus = (member: string, status: MemberStatus) => {
    setMemberStatuses(prev => ({ ...prev, [member]: status }));
  };

  const togglePromoDone = (index: number) => {
    setPromos(prev => { const n = [...prev]; n[index].done = !n[index].done; return n; });
  };
  
  const assignPromo = (index: number, newAssignee: string) => {
    setPromos(prev => { const n = [...prev]; n[index].assignee = newAssignee; return n; });
  };

  const addExpense = () => {
    if (!newExpense.description || !newExpense.amount) return toast.error("입력값을 확인하세요.");
    setExpenses(prev => [...prev, {
      id: Math.random().toString(36).substr(2, 9),
      date: newExpense.date, description: newExpense.description, amount: parseInt(newExpense.amount, 10)
    }].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    setNewExpense({ date: new Date().toISOString().split('T')[0], description: "", amount: "" });
    setShowExpenseDialog(false);
    toast.success("지출이 추가되었습니다.");
  };

  const deleteExpense = (id: string) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
  };

  const handleRestock = () => {
    if (shuttleInput.amount === 0) return toast.error("수량을 입력하세요.");
    setShuttleLogs(prev => ([{
      id: Math.random().toString(36).substr(2, 9),
      type: "RESTOCK" as const, date: shuttleInput.date, amount: shuttleInput.amount
    }, ...prev] as ShuttleLog[]).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    setShuttleInput({ date: new Date().toISOString().split('T')[0], amount: 0, toMember: "" });
    setShowRestockDialog(false);
    toast.success("재고가 추가되었습니다.");
  };

  const handleDistribute = () => {
    if (!shuttleInput.toMember) return toast.error("대상을 입력하거나 선택하세요.");
    if (shuttleInput.amount === 0) return toast.error("수량을 입력하세요.");
    setShuttleLogs(prev => ([{
      id: Math.random().toString(36).substr(2, 9),
      type: "DISTRIBUTE" as const, date: shuttleInput.date, amount: shuttleInput.amount,
      givenAmount: shuttleInput.amount, toMember: shuttleInput.toMember
    }, ...prev] as ShuttleLog[]).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    setShuttleInput({ date: new Date().toISOString().split('T')[0], amount: 0, toMember: "" });
    setShowDistDialog(false);
    toast.success("배분 내역이 추가되었습니다.");
  };

  const deleteShuttleLog = (id: string) => {
    const log = shuttleLogs.find(l => l.id === id);
    if (!log) return;

    if (log.type === "DISTRIBUTE") {
      const confirmMsg = log.amount > 0 
        ? `이 배분 내역을 삭제하시겠습니까?\n남은 ${log.amount}통은 '소모(사용)' 처리되어 가방재고로 돌아가지 않습니다.\n(잘못 입력하여 가방으로 되돌려야 하는 경우, 수량을 0으로 만든 후 삭제하세요.)`
        : "이 내역을 삭제하시겠습니까?";
        
      if (window.confirm(confirmMsg)) {
        setShuttleLogs(prev => prev.filter(l => l.id !== id));
        toast.success("내역이 삭제되었습니다.");
      }
    } else {
      if (window.confirm("구매 내역을 삭제하시겠습니까? 전체 재고에서 차감됩니다.")) {
        setShuttleLogs(prev => prev.filter(l => l.id !== id));
        toast.success("구매 내역이 삭제되었습니다.");
      }
    }
  };

  const updateShuttleAmount = (id: string, delta: number) => {
    setShuttleLogs(prev => prev.map(l => {
      if (l.id === id) {
        if (l.type === "DISTRIBUTE") {
          const newAmount = Math.max(0, l.amount + delta);
          let newGiven = l.givenAmount ?? l.amount;
          
          if (delta > 0) {
            // Increasing hand = taking more from bag
            newGiven += delta;
          } else if (delta < 0) {
            // Decreasing hand = using up the shuttlecock
            // The bag stock stays reduced because it's not 'returned'
          }
          return { ...l, amount: newAmount, givenAmount: newGiven };
        } else {
          // For RESTOCK, delta just changes the purchase amount directly
          return { ...l, amount: Math.max(0, l.amount + delta) };
        }
      }
      return l;
    }));
  };

  const applyBaseBalance = () => {
    setBaseBalance(draftBaseBalance);
    setShowBaseBalanceDiag(false);
    toast.success("이월금이 업데이트 되었습니다.");
  };

  // Calculations
  const periodCurrentPayments = useMemo(() => payments[currentPeriod] || {}, [payments, currentPeriod]);
  
  const filteredMembers = useMemo(() => {
    return members.filter(m => genderFilter === "ALL" || memberGenders[m] === genderFilter);
  }, [members, memberGenders, genderFilter]);

  const activeMembersCount = members.filter(m => memberStatuses[m] === "ACTIVE").length;
  
  const totalIncome = useMemo(() => {
    let sum = 0;
    Object.values(payments).forEach(periodData => {
      Object.values(periodData).forEach(st => { if (st === "PAID") sum += 5000; });
    });
    return sum;
  }, [payments]);

  const markAllActiveAsPaid = () => {
    if (window.confirm(`${selectedYear}년 ${selectedMonth}월의 모든 '활동 중' 회원들의 회비를 입금 완료 처리하시겠습니까?`)) {
      setPayments(prev => {
        const pData = { ...(prev[currentPeriod] || {}) };
        members.forEach(m => {
          if (memberStatuses[m] === "ACTIVE" && pData[m] !== "EXEMPT") {
            pData[m] = "PAID";
          }
        });
        return { ...prev, [currentPeriod]: pData };
      });
      toast.success("전체 입금 완료 처리되었습니다.");
    }
  };

  const totalExpense = useMemo(() => expenses.reduce((acc, curr) => acc + curr.amount, 0), [expenses]);
  const totalBalance = baseBalance + totalIncome - totalExpense;

  const paidMembers = members.filter(m => periodCurrentPayments[m] === "PAID");
  const exemptMembers = members.filter(m => periodCurrentPayments[m] === "EXEMPT");
  const unpaidMembers = members.filter(m => periodCurrentPayments[m] !== "PAID" && periodCurrentPayments[m] !== "EXEMPT");

  const { bagStock, distributedStock, totalPurchased } = useMemo(() => {
    let totalRestock = 0;
    let totalGivenFromBag = 0;
    let currentInMemberHands = 0;
    
    shuttleLogs.forEach(l => {
      if (l.type === "RESTOCK") {
        totalRestock += l.amount;
      } else if (l.type === "DISTRIBUTE") {
        totalGivenFromBag += (l.givenAmount ?? l.amount);
        currentInMemberHands += l.amount;
      }
    });

    return { 
      totalPurchased: totalRestock,
      bagStock: Math.max(0, totalRestock - totalGivenFromBag),
      distributedStock: currentInMemberHands
    };
  }, [shuttleLogs]);

  const exportData = () => {
    const data = { members, memberGenders, payments, memberStatuses, expenses, promos, shuttleLogs, baseBalance };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `songbedong_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    toast.success("JSON 백업 파일이 다운로드되었습니다.");
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const result = JSON.parse(e.target?.result as string);
        if (result.members) setMembers(result.members);
        if (result.memberGenders) setMemberGenders(result.memberGenders);
        if (result.payments) setPayments(result.payments);
        if (result.memberStatuses) setMemberStatuses(result.memberStatuses);
        if (result.expenses) setExpenses(result.expenses);
        if (result.promos) setPromos(result.promos);
        if (result.baseBalance !== undefined) setBaseBalance(result.baseBalance);
        if (result.shuttleLogs) {
          setShuttleLogs(result.shuttleLogs.map((l: any) => ({
            ...l, amount: l.amount !== undefined ? l.amount : (l.amountTubes || 0)
          })));
        }
        toast.success("데이터를 성공적으로 복구했습니다.");
      } catch (error) {
        toast.error("잘못된 백업 파일입니다.");
      }
    };
    reader.readAsText(file);
    if (event.target) event.target.value = '';
  };

  const resetData = () => {
    if (window.confirm("🚨 경고: 모든 데이터가 완전히 삭제되며 초기 상태로 돌아갑니다. 진행하시겠습니까?")) {
      localStorage.clear();
      window.location.reload();
    }
  };

  const getDDay = (targetDate: string) => {
    const diff = Math.ceil((new Date(targetDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? `D-${diff}` : diff === 0 ? "D-Day" : `D+${Math.abs(diff)}`;
  };

  if (!isLoaded) return null;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50/50">
      <header className="bg-white px-8 py-5 border-b sticky top-0 z-30 flex justify-between items-center shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="bg-blue-600 p-2 rounded-xl text-white">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">송배동 운영 대시보드</h1>
            <p className="text-sm font-medium text-blue-600 mt-0.5">🔒 1인 권한 활성화됨</p>
          </div>
        </div>
        <div className="flex space-x-3 items-center">
          <input type="file" accept=".json" ref={fileInputRef} onChange={importData} className="hidden" />
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="text-slate-600 bg-white">
            <Upload className="w-4 h-4 mr-2" /> 백업 등록
          </Button>
          <Button variant="outline" size="sm" onClick={exportData} className="text-slate-600 bg-white">
            <Download className="w-4 h-4 mr-2" /> 다운로드
          </Button>
          <Button variant="destructive" size="sm" onClick={resetData} className="ml-2 font-semibold">
            <RefreshCcw className="w-4 h-4 mr-2" /> 초기화
          </Button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-8 space-y-8">
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-gradient-to-br from-blue-600 to-blue-700 text-white border-none shadow-lg shadow-blue-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-white/80 text-sm font-medium flex items-center">
                <Calendar className="w-4 h-4 mr-2" /> 다음 정기회식
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-1">10월 예정</div>
              <div className="inline-block bg-white/20 px-3 py-1 rounded-full text-sm font-semibold tracking-wide backdrop-blur-sm">
                예상 {getDDay('2026-10-15')}
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-none shadow-md bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-slate-500 text-sm font-medium flex items-center">
                <Info className="w-4 h-4 mr-2 text-indigo-500" /> 코트 예약 수칙
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-slate-800 leading-tight">
                예약 원칙: 7회 중 <span className="text-indigo-600">3번 코트 우선</span>, 나머지 3개는 타 코트
              </p>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-slate-500 text-sm font-medium flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 text-emerald-500" /> 비품 관리 현황
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-semibold text-slate-800 mb-2 text-sm">
                음료: <span className="text-emerald-600 font-bold bg-emerald-50 px-1 py-0.5 rounded ml-1">포카리 2병 필수</span>
              </p>
              <p className="font-semibold text-slate-800 mb-3 text-sm">
                셔틀콕: <span className="text-amber-600 font-bold bg-amber-50 px-1 py-0.5 rounded ml-1">회장 일괄 구매 후 무료 배분</span>
              </p>
              <div className="text-sm text-slate-500 mt-3 pt-3 border-t border-slate-50">
                ✔️ 간부 및 후보 현황<br/>
                <span className="font-medium text-slate-700 mt-1 inline-block">
                  <strong className="text-blue-600">간부:</strong> 완기, 도연, 제석 <br/>
                  <strong className="text-indigo-500">후보:</strong> 승훈, 예지
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="finance" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-white shadow-sm h-12 rounded-xl p-1 mb-6 border border-slate-100">
            <TabsTrigger value="finance" className="rounded-lg data-[state=active]:bg-slate-100 data-[state=active]:text-blue-700 data-[state=active]:shadow-sm font-semibold">회비 및 회원</TabsTrigger>
            <TabsTrigger value="shuttle" className="rounded-lg data-[state=active]:bg-slate-100 data-[state=active]:text-blue-700 data-[state=active]:shadow-sm font-semibold">셔틀콕 관리</TabsTrigger>
            <TabsTrigger value="expenses" className="rounded-lg data-[state=active]:bg-slate-100 data-[state=active]:text-blue-700 data-[state=active]:shadow-sm font-semibold">지출 장부</TabsTrigger>
            <TabsTrigger value="recruitment" className="rounded-lg data-[state=active]:bg-slate-100 data-[state=active]:text-blue-700 data-[state=active]:shadow-sm font-semibold">홍보 탭</TabsTrigger>
          </TabsList>

          <TabsContent value="finance" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card className="col-span-1 border-none shadow-md bg-white flex flex-col justify-center border-t-4 border-t-blue-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-slate-500 text-sm font-medium flex items-center justify-between">
                    <span>현재 총 잔액</span>
                    <Dialog open={showBaseBalanceDiag} onOpenChange={open => { setShowBaseBalanceDiag(open); if(open) setDraftBaseBalance(baseBalance); }}>
                      <DialogTrigger className="inline-flex items-center justify-center whitespace-nowrap text-xs text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg px-2.5 py-1.5 font-bold transition-colors">
                        <Edit2 className="w-3 h-3 mr-1" /> 이월금
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[320px] rounded-2xl">
                        <DialogHeader><DialogTitle>초기 이월금 수정</DialogTitle></DialogHeader>
                        <div className="py-4 space-y-3">
                          <label className="text-sm font-bold text-slate-700">금액 입력</label>
                          <div className="flex items-center relative">
                            <Input type="number" value={draftBaseBalance || ""} onChange={(e) => setDraftBaseBalance(parseInt(e.target.value) || 0)} className="rounded-xl h-12 pr-8 font-bold text-slate-800 text-lg" />
                            <span className="absolute right-4 text-slate-500 font-bold">원</span>
                          </div>
                          <p className="text-xs text-slate-500 font-medium">과거에서 이월된 잔금을 덮어쓰기 합니다.</p>
                        </div>
                        <DialogFooter><Button onClick={applyBaseBalance} className="w-full bg-blue-600 hover:bg-blue-700 rounded-xl h-11 font-bold">완료하기</Button></DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-extrabold text-slate-800 tracking-tight">
                    {totalBalance.toLocaleString()}원
                  </div>
                  <div className="mt-4 space-y-2 text-sm font-medium border-t pt-3 border-slate-50">
                    <div className="flex justify-between items-center text-slate-500">
                      <span className="flex items-center"><TrendingUp className="w-3.5 h-3.5 mr-1 text-blue-500" /> 총 수입 누적</span>
                      <span className="text-slate-700">{totalIncome.toLocaleString()}원</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-500">
                      <span className="flex items-center"><TrendingDown className="w-3.5 h-3.5 mr-1 text-red-400" /> 총 지출 누적</span>
                      <span className="text-slate-700">{totalExpense.toLocaleString()}원</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="col-span-1 md:col-span-3 space-y-4">
                <div className="flex items-center justify-between bg-white px-6 py-4 rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
                  <div className="flex items-center space-x-4 min-w-max">
                    <Select value={selectedYear.toString()} onValueChange={(val) => setSelectedYear(Number(val))}>
                      <SelectTrigger className="w-[80px] h-10 text-base font-bold bg-slate-50 border-slate-100 text-slate-800">
                        <SelectValue placeholder="연도" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {YEARS.map(y => <SelectItem key={y} value={y.toString()} className="font-semibold">{y}년</SelectItem>)}
                      </SelectContent>
                    </Select>

                    <Select value={selectedMonth.toString()} onValueChange={(val) => setSelectedMonth(Number(val))}>
                      <SelectTrigger className="w-[80px] h-10 text-base font-bold bg-slate-50 border-none shadow-none text-blue-700">
                        <SelectValue placeholder="월 선택" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {MONTHS.map(m => <SelectItem key={m} value={m.toString()} className="font-semibold">{m}월</SelectItem>)}
                      </SelectContent>
                    </Select>

                    <div className="h-6 w-px bg-slate-200 hidden md:block mx-2"></div>

                    <div className="hidden md:flex space-x-6 text-sm font-semibold">
                      <div className="text-slate-600">지향: <span className="text-slate-800">45명</span></div>
                      <div className="text-slate-600">실질: <span className="text-blue-600">{activeMembersCount}명</span></div>
                      <div className="text-slate-600">입금: <span className="text-emerald-500">{paidMembers.length}명</span></div>
                      <div className="text-slate-600">미납: <span className="text-red-500">{unpaidMembers.length}명</span></div>
                    </div>
                  </div>
                  <div className="flex space-x-2 pl-4">
                    <Button variant="outline" size="sm" onClick={markAllActiveAsPaid} className="hidden md:flex text-emerald-600 bg-emerald-50 border-emerald-100 hover:bg-emerald-100">
                      <CheckCheck className="w-4 h-4 mr-2" /> 일괄 입금확인
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => {
                      const text = unpaidMembers.join(", ");
                      navigator.clipboard.writeText(`[${currentPeriod}] 회비 미납자\n${text}`);
                      toast.success("미납자 복사 완료", { description: text });
                    }}>
                      <Copy className="w-4 h-4 mr-1.5" /> 미납자 복사
                    </Button>
                  </div>
                </div>

                <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden text-sm relative z-0">
                  <div className="px-4 py-3 bg-white border-b flex justify-between items-center">
                    <div className="flex bg-slate-100 p-1 rounded-xl">
                      <button onClick={() => setGenderFilter("ALL")} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${genderFilter === "ALL" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>전체보기</button>
                      <button onClick={() => setGenderFilter("M")} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${genderFilter === "M" ? "bg-blue-500 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>남자만</button>
                      <button onClick={() => setGenderFilter("F")} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${genderFilter === "F" ? "bg-pink-500 text-white shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>여자만</button>
                    </div>

                    <Dialog open={showAddMember} onOpenChange={setShowAddMember}>
                      <DialogTrigger className="inline-flex items-center text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors">
                        <UserPlus className="w-3.5 h-3.5 mr-1" /> 새 회원 추가
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[320px] rounded-2xl">
                        <DialogHeader><DialogTitle>신규 회원 등록</DialogTitle></DialogHeader>
                        <div className="py-4 space-y-4">
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">성별 선택</label>
                            <Select value={newMemberGender} onValueChange={(val) => { if (val === "M" || val === "F") setNewMemberGender(val) }}>
                              <SelectTrigger className="w-full h-11"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="M" className="font-bold text-blue-600">남자</SelectItem>
                                <SelectItem value="F" className="font-bold text-pink-600">여자</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">회원 이름</label>
                            <Input value={newMemberName} onChange={e => setNewMemberName(e.target.value)} placeholder="이름 입력" className="rounded-xl h-11" onKeyDown={e => e.key === 'Enter' && addMember()} />
                          </div>
                        </div>
                        <DialogFooter><Button onClick={addMember} className="w-full bg-blue-600 hover:bg-blue-700 rounded-xl h-11 font-bold">등록하기</Button></DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                  <div className="max-h-[500px] overflow-auto">
                    <Table>
                      <TableHeader className="bg-slate-50 sticky top-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                        <TableRow className="border-none hover:bg-slate-50">
                          <TableHead className="w-16 text-center">No</TableHead>
                          <TableHead className="font-semibold text-slate-700">이름</TableHead>
                          <TableHead className="font-semibold text-slate-700 text-center w-16">성별</TableHead>
                          <TableHead className="font-semibold text-slate-700 w-32">활동 상태</TableHead>
                          <TableHead className="font-semibold text-slate-700 w-32">회비 현황</TableHead>
                          <TableHead className="font-semibold text-slate-700 w-20 text-center">관리</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredMembers.map((member, i) => {
                          const pStat = periodCurrentPayments[member] || "UNPAID";
                          const mStat = memberStatuses[member];
                          const gender = memberGenders[member];
                          return (
                            <TableRow key={member} className="hover:bg-slate-50/50">
                              <TableCell className="text-center font-medium text-slate-400">{i + 1}</TableCell>
                              <TableCell className="font-bold text-slate-700 text-base">{member}</TableCell>
                              <TableCell className="text-center">
                                <span className={`text-xs font-bold px-2 py-1 rounded-md ${gender === 'M' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                                  {gender === 'M' ? '남' : '여'}
                                </span>
                              </TableCell>
                              <TableCell>
                                <Select value={mStat} onValueChange={(val) => updateMemberStatus(member, val as MemberStatus)}>
                                  <SelectTrigger className={`w-28 h-8 text-xs font-semibold border-none ${mStat === 'ACTIVE' ? 'bg-blue-50 text-blue-700' : mStat === 'WARNING' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="ACTIVE" className="text-blue-700 font-semibold">활동 중</SelectItem>
                                    <SelectItem value="WARNING" className="text-amber-700 font-semibold">관리 대상</SelectItem>
                                    <SelectItem value="DORMANT" className="text-slate-500 font-semibold">휴면</SelectItem>
                                  </SelectContent>
                                </Select>
                              </TableCell>
                              <TableCell>
                                <DropdownMenu>
                                  <DropdownMenuTrigger className={`outline-none flex items-center h-8 px-3 text-xs font-semibold rounded-lg ${pStat === 'PAID' ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : pStat === 'EXEMPT' ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                                    {pStat === "PAID" ? "입금확인" : pStat === "EXEMPT" ? "면제" : "미납"}
                                    <ChevronDown className="w-3 h-3 ml-1 opacity-50" />
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="start" className="rounded-xl w-28 p-1">
                                    <DropdownMenuItem onClick={() => updatePaymentStatus(member, "PAID")} className="font-semibold text-emerald-700 focus:bg-emerald-50 text-xs">입금완료</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => updatePaymentStatus(member, "EXEMPT")} className="font-semibold text-indigo-700 focus:bg-indigo-50 text-xs">면제 처리</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => updatePaymentStatus(member, "UNPAID")} className="font-semibold text-slate-600 focus:bg-slate-100 text-xs">미납</DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                              <TableCell className="text-center">
                                <Button variant="ghost" size="sm" className="text-slate-400 hover:bg-red-50 hover:text-red-500 h-8 w-12 font-semibold text-xs" onClick={() => deleteMember(member)}>삭제</Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="shuttle" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card className="border-none shadow-md bg-white border-t-4 border-t-indigo-500 flex flex-col justify-center">
                <CardHeader className="pb-2">
                  <CardTitle className="text-slate-600 text-sm font-medium flex items-center justify-between">
                    <span>전체 구매량</span>
                    <TrendingUp className="w-4 h-4 text-indigo-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-extrabold text-slate-800 tracking-tight flex items-end">
                    {totalPurchased}<span className="text-xl font-bold ml-1 text-slate-500 mb-1">통</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-medium">지금까지 구매한 전체 콕</p>
                </CardContent>
              </Card>

              <Card className="border-none shadow-md bg-white border-t-4 border-t-emerald-500 flex flex-col justify-center">
                <CardHeader className="pb-2">
                  <CardTitle className="text-slate-600 text-sm font-medium flex items-center justify-between">
                    <span>가방 재고 (잔량)</span>
                    <Box className="w-4 h-4 text-emerald-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-extrabold text-slate-800 tracking-tight flex items-end">
                    {bagStock}<span className="text-xl font-bold ml-1 text-slate-500 mb-1">통</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-medium">배분 가능한 가방 속 잔여량</p>
                </CardContent>
              </Card>

              <Card className="border-none shadow-md bg-white border-t-4 border-t-blue-500 flex flex-col justify-center">
                <CardHeader className="pb-2">
                  <CardTitle className="text-slate-600 text-sm font-medium flex items-center justify-between">
                    <span>멤버 보유 총합</span>
                    <Users className="w-4 h-4 text-blue-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-extrabold text-slate-800 tracking-tight flex items-end">
                    {distributedStock}<span className="text-xl font-bold ml-1 text-slate-500 mb-1">통</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-medium">현재 멤버들이 사용 중인 수량</p>
                </CardContent>
              </Card>

              <div className="flex flex-col space-y-3 justify-center">
                <Dialog open={showRestockDialog} onOpenChange={setShowRestockDialog}>
                  <DialogTrigger className="inline-flex items-center justify-center text-sm font-bold transition-colors shadow-sm h-12 px-8 rounded-2xl bg-emerald-500 text-white hover:bg-emerald-600 w-full">
                    콕 구매 (재고 추가)
                  </DialogTrigger>
                  <DialogContent className="rounded-2xl sm:max-w-md">
                    <DialogHeader><DialogTitle>새 셔틀콕 입고</DialogTitle></DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700">날짜</label>
                        <Input type="date" value={shuttleInput.date} onChange={e => setShuttleInput({...shuttleInput, date: e.target.value})} className="rounded-xl" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700">수량 (통)</label>
                        <Input type="number" min={0} value={shuttleInput.amount || ""} onChange={e => setShuttleInput({...shuttleInput, amount: parseInt(e.target.value)||0})} className="rounded-xl h-12 text-lg font-bold" />
                      </div>
                    </div>
                    <DialogFooter><Button className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 rounded-xl font-bold" onClick={handleRestock}>저장</Button></DialogFooter>
                  </DialogContent>
                </Dialog>
                
                <Dialog open={showDistDialog} onOpenChange={setShowDistDialog}>
                  <DialogTrigger className="inline-flex items-center justify-center text-sm font-bold transition-colors shadow-sm h-12 px-8 rounded-2xl bg-slate-800 text-white hover:bg-slate-700 w-full">
                    콕 배분 (회원에게 전달)
                  </DialogTrigger>
                  <DialogContent className="rounded-2xl sm:max-w-md">
                    <DialogHeader><DialogTitle>셔틀콕 전달 및 배분 로그</DialogTitle></DialogHeader>
                    <div className="space-y-4 py-2">
                       <div className="flex flex-wrap gap-2 mb-2">
                        <Button variant="outline" size="sm" className="rounded-lg bg-slate-50 border-slate-200" onClick={()=>setShuttleInput({...shuttleInput, toMember: "홍영준", amount: 2})}>영준 (2통)</Button>
                        <Button variant="outline" size="sm" className="rounded-lg bg-slate-50 border-slate-200" onClick={()=>setShuttleInput({...shuttleInput, toMember: "임동욱", amount: 1})}>동욱 (1통)</Button>
                        {["양예지", "장재혁", "김우혁", "김도연"].map(n => <Button key={n} variant="outline" size="sm" className="rounded-lg bg-slate-50 border-slate-200" onClick={()=>setShuttleInput({...shuttleInput, toMember: n, amount: 1})}>{n}</Button>)}
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700">대상 개인 혹은 이름</label>
                        <Input placeholder="이름 입력" value={shuttleInput.toMember} onChange={e => setShuttleInput({...shuttleInput, toMember: e.target.value})} className="rounded-xl" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700">수량 (통)</label>
                        <Input type="number" min={0} value={shuttleInput.amount || ""} onChange={e => setShuttleInput({...shuttleInput, amount: parseInt(e.target.value)||0})} className="rounded-xl h-11" />
                      </div>
                    </div>
                    <DialogFooter><Button className="w-full h-11 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold" onClick={handleDistribute}>배분 내역 올리기</Button></DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <Card className="border-none shadow-sm bg-white">
              <CardHeader className="border-b border-slate-50">
                <CardTitle className="text-lg">재고 현황 및 배분 내역</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {shuttleLogs.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 font-medium">기록된 콕 내역이 없습니다.</div>
                ) : (
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow className="border-none">
                        <TableHead>날짜</TableHead>
                        <TableHead>구분</TableHead>
                        <TableHead>대상</TableHead>
                        <TableHead>수량</TableHead>
                        <TableHead className="w-16"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {shuttleLogs.map(l => (
                        <TableRow key={l.id} className="border-slate-100 hover:bg-slate-50/50">
                          <TableCell className="font-medium text-slate-500">{l.date}</TableCell>
                          <TableCell>
                            <span className={`text-xs font-bold px-2 py-1.5 rounded-lg ${
                              l.type === 'RESTOCK' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {l.type === 'RESTOCK' ? '재고 입고' : '회원 보유'}
                            </span>
                          </TableCell>
                          <TableCell className="font-bold text-slate-800">{l.toMember || "-"}</TableCell>
                          <TableCell className="font-bold text-slate-700">
                            <div className="flex items-center space-x-3">
                              <button 
                                onClick={() => updateShuttleAmount(l.id, -1)}
                                className="p-1 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="min-w-[24px] text-center">{l.amount}통</span>
                              <button 
                                onClick={() => updateShuttleAmount(l.id, 1)}
                                className="p-1 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" className="text-slate-400 hover:text-red-500 p-0 h-auto font-medium" onClick={() => deleteShuttleLog(l.id)}>삭제</Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="recruitment" className="space-y-6">
            <Card className="border-none shadow-md bg-white">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl flex items-center"><Megaphone className="w-5 h-5 mr-2 text-indigo-500" /> 모집글 로테이션</CardTitle>
                    <CardDescription className="mt-2 text-sm text-slate-500">
                      홍보 채널별 담당자를 지정하고 완수 여부를 체크하세요. <br/>
                      <div className="bg-indigo-50 p-3 rounded-xl border border-indigo-100 mt-3 space-y-1">
                        <strong className="text-indigo-700 block text-base">💡 블라인드 월 2회 홍보 (아이디 비공개, 현질하기 활용)</strong>
                        <p className="text-indigo-600 font-medium">승훈, 완기, 도연, 예지, 재혁, 재용 ➜ 돌아가면서 각각 다른 게시판에 홍보</p>
                      </div>
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {promos.map((promo, idx) => (
                    <div key={promo.name} className={`p-4 rounded-2xl border transition-colors ${promo.done ? 'bg-emerald-50/50 border-emerald-100' : 'bg-white border-slate-200'}`}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="font-bold text-slate-800 text-lg flex items-center">
                          {promo.name}
                          {promo.done && <Check className="w-4 h-4 ml-1.5 text-emerald-500" />}
                        </div>
                        <Switch checked={promo.done} onCheckedChange={() => togglePromoDone(idx)} className="data-[state=checked]:bg-emerald-500 scale-90" />
                      </div>
                      <div className="flex items-center justify-between mt-2 pt-3 border-t border-slate-100/60">
                        <span className="text-sm font-medium text-slate-500">현재 담당자</span>
                        <Select value={promo.assignee} onValueChange={(val) => val && assignPromo(idx, val)}>
                          <SelectTrigger className="w-[100px] h-8 text-xs font-semibold bg-blue-50 text-blue-700 border-none"><SelectValue /></SelectTrigger>
                          <SelectContent>{PROMO_ASSIGNEES.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="expenses" className="space-y-6">
            <Card className="border-none shadow-md bg-white">
              <CardHeader className="flex flex-row items-center justify-between border-b border-slate-50 pb-4">
                <div><CardTitle className="flex items-center text-xl"><Coins className="w-5 h-5 mr-2 text-amber-500" /> 지출 장부</CardTitle></div>
                <Dialog open={showExpenseDialog} onOpenChange={setShowExpenseDialog}>
                  <DialogTrigger className="inline-flex items-center justify-center whitespace-nowrap text-sm text-white bg-amber-500 hover:bg-amber-600 shadow-sm rounded-xl font-bold px-4 py-2 h-9">지출 내역 추가</DialogTrigger>
                  <DialogContent className="rounded-2xl sm:max-w-md">
                    <DialogHeader><DialogTitle>새 지출 등록</DialogTitle></DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2"><label className="text-sm font-bold text-slate-700">날짜</label><Input type="date" value={newExpense.date} onChange={e => setNewExpense({...newExpense, date: e.target.value})} className="h-11 rounded-xl" /></div>
                      <div className="space-y-2"><label className="text-sm font-bold text-slate-700">적요 (내용)</label><Input placeholder="예: 구급약품 구매" value={newExpense.description} onChange={e => setNewExpense({...newExpense, description: e.target.value})} className="h-11 rounded-xl" /></div>
                      <div className="space-y-2"><label className="text-sm font-bold text-slate-700">금액</label><Input type="number" placeholder="예: 15000" value={newExpense.amount} onChange={e => setNewExpense({...newExpense, amount: e.target.value})} className="h-11 rounded-xl" /></div>
                    </div>
                    <DialogFooter><Button className="w-full h-11 bg-amber-500 hover:bg-amber-600 rounded-xl font-bold" onClick={addExpense}>저장하기</Button></DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent className="p-0">
                {expenses.length === 0 ? <div className="p-12 text-center text-slate-400 font-medium">기록된 지출 내역이 없습니다.</div> : (
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow className="border-none">
                        <TableHead className="w-32">날짜</TableHead><TableHead>내용</TableHead><TableHead className="text-right">금액</TableHead><TableHead className="w-16"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {expenses.map(e => (
                        <TableRow key={e.id} className="border-slate-100 hover:bg-slate-50/50">
                          <TableCell className="font-medium text-slate-500">{e.date}</TableCell>
                          <TableCell className="font-bold text-slate-800">{e.description}</TableCell>
                          <TableCell className="text-right font-bold text-red-500">-{e.amount.toLocaleString()}원</TableCell>
                          <TableCell><Button variant="ghost" size="sm" className="text-slate-400 hover:text-red-500 font-bold" onClick={() => deleteExpense(e.id)}>삭제</Button></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

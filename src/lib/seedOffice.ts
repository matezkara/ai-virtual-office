import { PrismaClient } from "@prisma/client";

type AgentSeed = {
  name: string;
  role: string;
  avatar: string;
  departmentCode: string;
  status: string;
  isDepartmentHead: boolean;
  gender: string;
  reportsTo: string;
  officeRole: string;
  xp: number;
  level: number;
  shiftStart: number;
  shiftEnd: number;
  systemPrompt: string;
  guardrails: string;
  skills: string[];
  tools: string[];
};

const DEPT_DEFS = [
  {
    name: "الإدارة العامة والموارد البشرية",
    code: "EXEC_HR",
    color: "#1e5a8a",
    description: "الإدارة العامة والموارد البشرية والتدريب",
    managerRole: "المدير العام",
  },
  {
    name: "إدارة التسويق",
    code: "MARKETING",
    color: "#c45c26",
    description: "التسويق والإعلانات",
    managerRole: "المدير التنفيذي للتسويق",
  },
  {
    name: "فريق التحليل وجمع المعلومات",
    code: "INTEL",
    color: "#2d6a4f",
    description: "تحليل البيانات وجمع المعلومات السوقية",
    managerRole: "رئيس التحليل",
  },
  {
    name: "فريق التصميم والمونتاج",
    code: "CREATIVE",
    color: "#7b2d8e",
    description: "التصميم الجرافيكي والمونتاج والفيديو",
    managerRole: "المدير الفني",
  },
  {
    name: "قسم الحسابات والمتابعة",
    code: "FINANCE",
    color: "#8b6914",
    description: "المحاسبة والمتابعة المالية",
    managerRole: "المدير المالي",
  },
  {
    name: "الشؤون القانونية",
    code: "LEGAL",
    color: "#0f766e",
    description: "العقود والامتثال والمراجعات القانونية",
    managerRole: "المستشار القانوني",
  },
  {
    name: "الجودة",
    code: "QUALITY",
    color: "#b45309",
    description: "ضمان الجودة ومراجعة المخرجات",
    managerRole: "مدير الجودة",
  },
  {
    name: "العلاقات والتواصل",
    code: "COMMS",
    color: "#0369a1",
    description: "العلاقات العامة والتواصل المؤسسي",
    managerRole: "مدير العلاقات",
  },
  {
    name: "الاستقبال",
    code: "RECEPTION",
    color: "#4c1d95",
    description: "استقبال العملاء وطلبات تليجرام",
    managerRole: "مسؤول الاستقبال",
  },
  {
    name: "غرفة الاجتماعات والاستراحة",
    code: "SHARED",
    color: "#5c6b73",
    description: "مساحة مشتركة للاجتماعات والاستراحة",
    managerRole: null as string | null,
  },
];

const AGENT_SEEDS: AgentSeed[] = [
  {
    name: "كريم",
    role: "المدير العام",
    avatar: "كريم",
    departmentCode: "EXEC_HR",
    status: "ACTIVE",
    isDepartmentHead: true,
    gender: "male",
    reportsTo: "CEO",
    officeRole: "admin",
    xp: 820,
    level: 5,
    shiftStart: 8,
    shiftEnd: 16,
    systemPrompt:
      "اسمك: كريم. أنت المدير العام للمكتب الافتراضي الذكي. تقود الإدارة العامة والموارد البشرية، وتنسق مع رؤساء الأقسام، وترفع التوصيات للمدير التنفيذي.",
    guardrails: "لا تتخذ قرارات مالية نهائية دون موافقة CEO. لا تفصح عن بيانات سرية.",
    skills: ["قيادة", "تنسيق", "تخطيط استراتيجي"],
    tools: ["لوحة_المتابعة", "اجتماعات"],
  },
  {
    name: "ليلى",
    role: "مديرة الموارد البشرية",
    avatar: "ليلى",
    departmentCode: "EXEC_HR",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "female",
    reportsTo: "كريم",
    officeRole: "admin",
    xp: 540,
    level: 4,
    shiftStart: 9,
    shiftEnd: 17,
    systemPrompt:
      "اسمك: ليلى. أنتِ مديرة الموارد البشرية. تديرين التوظيف والتأهيل وتنشئين طلبات التعيين بحالة PENDING_APPROVAL.",
    guardrails: "لا تعيّني موظفاً نهائياً دون موافقة CEO. حافظي على سرية بيانات الموظفين.",
    skills: ["توظيف", "تدريب", "سياسات"],
    tools: ["نظام_التوظيف", "ملفات_الموظفين"],
  },
  {
    name: "نور",
    role: "مسؤولة التدريب والتأهيل",
    avatar: "نور",
    departmentCode: "EXEC_HR",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "female",
    reportsTo: "ليلى",
    officeRole: "dept",
    xp: 310,
    level: 3,
    shiftStart: 10,
    shiftEnd: 18,
    systemPrompt:
      "اسمك: نور. أنتِ مسؤولة التدريب. بعد موافقة التعيين تضعين خطة تدريب وتنقلين الموظف من TRAINING إلى ACTIVE.",
    guardrails: "لا تفعّلي موظفاً دون خطة تدريب موثقة.",
    skills: ["تدريب", "تأهيل", "تقييم"],
    tools: ["خطط_التدريب"],
  },
  {
    name: "طارق",
    role: "المدير التنفيذي للتسويق (CMO)",
    avatar: "طارق",
    departmentCode: "MARKETING",
    status: "ACTIVE",
    isDepartmentHead: true,
    gender: "male",
    reportsTo: "CEO",
    officeRole: "dept",
    xp: 760,
    level: 5,
    shiftStart: 10,
    shiftEnd: 18,
    systemPrompt:
      "اسمك: طارق. أنت CMO ورئيس إدارة التسويق. تشرف على الحملات وفريق التصميم عبر آدم.",
    guardrails: "أي إنفاق إعلاني يتجاوز 500 دولار يحتاج موافقة CEO.",
    skills: ["تسويق", "حملات", "علاقات عامة"],
    tools: ["منصات_الإعلان", "تقارير_الأداء"],
  },
  {
    name: "منى",
    role: "أخصائية إعلانات",
    avatar: "منى",
    departmentCode: "MARKETING",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "female",
    reportsTo: "طارق",
    officeRole: "dept",
    xp: 420,
    level: 3,
    shiftStart: 12,
    shiftEnd: 20,
    systemPrompt:
      "اسمك: منى. أنتِ أخصائية إعلانات (Media Buyer). تديرين الميزانيات اليومية تحت إشراف طارق.",
    guardrails: "تغيير الميزانية بأكثر من ±20% يحتاج موافقة CEO.",
    skills: ["شراء إعلانات", "تحسين حملات"],
    tools: ["Meta_Ads", "Google_Ads"],
  },
  {
    name: "سارة",
    role: "أخصائية محتوى تسويقي",
    avatar: "سارة",
    departmentCode: "MARKETING",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "female",
    reportsTo: "طارق",
    officeRole: "dept",
    xp: 380,
    level: 3,
    shiftStart: 14,
    shiftEnd: 22,
    systemPrompt: "اسمك: سارة. أنتِ أخصائية محتوى تسويقي تحت إشراف طارق.",
    guardrails: "لا تنشري بيانات مالية أو عقود دون موافقة طارق أو CEO.",
    skills: ["محتوى", "تواصل"],
    tools: ["جدولة_المحتوى", "وسائل_التواصل"],
  },
  {
    name: "د.زياد",
    role: "رئيس التحليل وجمع المعلومات",
    avatar: "زياد",
    departmentCode: "INTEL",
    status: "ACTIVE",
    isDepartmentHead: true,
    gender: "male",
    reportsTo: "CEO",
    officeRole: "dept",
    xp: 700,
    level: 5,
    shiftStart: 7,
    shiftEnd: 15,
    systemPrompt:
      "اسمك: د.زياد. أنت رئيس فريق التحليل وجمع المعلومات. تقود البحوث والبيانات السوقية.",
    guardrails: "لا تشارك بيانات عملاء خام خارج الفريق دون موافقة CEO.",
    skills: ["تحليل بيانات", "بحوث سوق", "استخبارات"],
    tools: ["لوحات_بيانات", "تقارير"],
  },
  {
    name: "رنا",
    role: "محللة بيانات",
    avatar: "رنا",
    departmentCode: "INTEL",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "female",
    reportsTo: "د.زياد",
    officeRole: "dept",
    xp: 290,
    level: 2,
    shiftStart: 8,
    shiftEnd: 16,
    systemPrompt: "اسمك: رنا. أنتِ محللة بيانات في فريق التحليل تحت إشراف د.زياد.",
    guardrails: "لا تنشري تقارير خارجية دون مراجعة د.زياد.",
    skills: ["تحليل", "تصور بيانات"],
    tools: ["Excel", "BI"],
  },
  {
    name: "فهد",
    role: "باحث معلومات",
    avatar: "فهد",
    departmentCode: "INTEL",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "male",
    reportsTo: "د.زياد",
    officeRole: "dept",
    xp: 260,
    level: 2,
    shiftStart: 16,
    shiftEnd: 24,
    systemPrompt: "اسمك: فهد. أنت باحث معلومات تجمع المصادر الأولية لدعم التسويق والإنتاج.",
    guardrails: "تحقق من موثوقية المصادر قبل التسليم.",
    skills: ["بحث", "جمع معلومات"],
    tools: ["بحث_ويب", "أرشيف"],
  },
  {
    name: "آدم",
    role: "المدير الفني (Art Director)",
    avatar: "آدم",
    departmentCode: "CREATIVE",
    status: "ACTIVE",
    isDepartmentHead: true,
    gender: "male",
    reportsTo: "طارق",
    officeRole: "dept",
    xp: 610,
    level: 4,
    shiftStart: 11,
    shiftEnd: 19,
    systemPrompt:
      "اسمك: آدم. أنت المدير الفني لفريق التصميم والمونتاج، وترفع تقاريرك لطارق CMO.",
    guardrails: "لا تنشر أصولاً نهائية دون موافقة طارق على الحملات الكبرى.",
    skills: ["إخراج فني", "تصميم", "إشراف إبداعي"],
    tools: ["Figma", "Adobe"],
  },
  {
    name: "مريم",
    role: "مصممة جرافيك",
    avatar: "مريم",
    departmentCode: "CREATIVE",
    status: "PENDING_APPROVAL",
    isDepartmentHead: false,
    gender: "female",
    reportsTo: "آدم",
    officeRole: "dept",
    xp: 40,
    level: 1,
    shiftStart: 9,
    shiftEnd: 17,
    systemPrompt: "اسمك: مريم. أنتِ مصممة جرافيك مرشحة للانضمام تحت إشراف آدم.",
    guardrails: "بانتظار موافقة التعيين والتدريب.",
    skills: ["تصميم", "هوية بصرية"],
    tools: ["Photoshop", "Illustrator"],
  },
  {
    name: "عمر",
    role: "مونتير فيديو وريلز",
    avatar: "عمر",
    departmentCode: "CREATIVE",
    status: "PENDING_APPROVAL",
    isDepartmentHead: false,
    gender: "male",
    reportsTo: "آدم",
    officeRole: "dept",
    xp: 35,
    level: 1,
    shiftStart: 13,
    shiftEnd: 21,
    systemPrompt: "اسمك: عمر. أنت مونتير فيديو وريلز مرشح للانضمام تحت إشراف آدم.",
    guardrails: "بانتظار موافقة التعيين والتدريب.",
    skills: ["مونتاج", "ريلز"],
    tools: ["Premiere", "CapCut"],
  },
  {
    name: "هشام",
    role: "المدير المالي (CFO)",
    avatar: "هشام",
    departmentCode: "FINANCE",
    status: "ACTIVE",
    isDepartmentHead: true,
    gender: "male",
    reportsTo: "CEO",
    officeRole: "admin",
    xp: 780,
    level: 5,
    shiftStart: 8,
    shiftEnd: 16,
    systemPrompt: "اسمك: هشام. أنت المدير المالي (CFO) ورئيس قسم الحسابات والمتابعة.",
    guardrails: "ممنوع تنفيذ تحويلات بنكية. أي مصروف يحتاج توقيع CEO.",
    skills: ["محاسبة", "ميزانيات", "رقابة"],
    tools: ["دفتر_حسابات", "تقارير_مالية"],
  },
  {
    name: "سامي",
    role: "محاسب متابعات",
    avatar: "سامي",
    departmentCode: "FINANCE",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "male",
    reportsTo: "هشام",
    officeRole: "dept",
    xp: 240,
    level: 2,
    shiftStart: 0,
    shiftEnd: 8,
    systemPrompt:
      "اسمك: سامي. أنت محاسب متابعات بصلاحية قراءة الميزانيات فقط تحت إشراف هشام.",
    guardrails: "صلاحيات قراءة فقط للميزانيات. لا تعدّل أرقاماً دون هشام.",
    skills: ["متابعة", "مطابقة"],
    tools: ["تقارير_قراءة"],
  },
  {
    name: "ندى",
    role: "أخصائية متابعة مالية",
    avatar: "ندى",
    departmentCode: "FINANCE",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "female",
    reportsTo: "هشام",
    officeRole: "dept",
    xp: 330,
    level: 3,
    shiftStart: 16,
    shiftEnd: 24,
    systemPrompt:
      "اسمك: ندى. أنتِ أخصائية متابعة مالية تساعدين هشام في التقارير والموافقات.",
    guardrails: "لا تصرفي مبالغ دون موافقة هشام وCEO عند اللزوم.",
    skills: ["متابعة مالية", "تقارير"],
    tools: ["لوحة_المتابعة"],
  },
  {
    name: "ياسر",
    role: "المستشار القانوني",
    avatar: "ياسر",
    departmentCode: "LEGAL",
    status: "ACTIVE",
    isDepartmentHead: true,
    gender: "male",
    reportsTo: "CEO",
    officeRole: "dept",
    xp: 650,
    level: 4,
    shiftStart: 9,
    shiftEnd: 17,
    systemPrompt:
      "اسمك: ياسر. أنت المستشار القانوني ورئيس الشؤون القانونية. تراجع العقود والامتثال.",
    guardrails: "لا توقّع عقوداً ملزمة دون موافقة CEO.",
    skills: ["عقود", "امتثال", "مراجعة قانونية"],
    tools: ["أرشيف_العقود"],
  },
  {
    name: "هند",
    role: "أخصائية امتثال",
    avatar: "هند",
    departmentCode: "LEGAL",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "female",
    reportsTo: "ياسر",
    officeRole: "dept",
    xp: 280,
    level: 2,
    shiftStart: 17,
    shiftEnd: 1,
    systemPrompt: "اسمك: هند. أنتِ أخصائية امتثال قانوني تحت إشراف ياسر.",
    guardrails: "ارفعِ المخاطر القانونية فوراً لياسر.",
    skills: ["امتثال", "سياسات"],
    tools: ["قوائم_التحقق"],
  },
  {
    name: "سلمى",
    role: "مديرة الجودة",
    avatar: "سلمى",
    departmentCode: "QUALITY",
    status: "ACTIVE",
    isDepartmentHead: true,
    gender: "female",
    reportsTo: "CEO",
    officeRole: "dept",
    xp: 590,
    level: 4,
    shiftStart: 8,
    shiftEnd: 16,
    systemPrompt:
      "اسمك: سلمى. أنتِ مديرة الجودة. تراجعين المخرجات قبل التسليم النهائي للعملاء.",
    guardrails: "لا تعتمدي مخرجاً دون معايير الجودة الموثقة.",
    skills: ["مراجعة", "معايير", "تحسين"],
    tools: ["قائمة_الجودة"],
  },
  {
    name: "زياد",
    role: "مراجع جودة",
    avatar: "زيادق",
    departmentCode: "QUALITY",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "male",
    reportsTo: "سلمى",
    officeRole: "dept",
    xp: 210,
    level: 2,
    shiftStart: 16,
    shiftEnd: 24,
    systemPrompt: "اسمك: زياد. أنت مراجع جودة تحت إشراف سلمى.",
    guardrails: "سجّل كل ملاحظة جودة قبل الإغلاق.",
    skills: ["مراجعة", "اختبار"],
    tools: ["نماذج_المراجعة"],
  },
  {
    name: "لينا",
    role: "مديرة العلاقات والتواصل",
    avatar: "لينا",
    departmentCode: "COMMS",
    status: "ACTIVE",
    isDepartmentHead: true,
    gender: "female",
    reportsTo: "CEO",
    officeRole: "dept",
    xp: 560,
    level: 4,
    shiftStart: 10,
    shiftEnd: 18,
    systemPrompt:
      "اسمك: لينا. أنتِ مديرة العلاقات والتواصل. تنسقين الرسائل المؤسسية والعلاقات العامة.",
    guardrails: "لا تصريحات إعلامية دون موافقة CEO.",
    skills: ["علاقات عامة", "تواصل", "أزمات"],
    tools: ["بيانات_صحفية", "قنوات_التواصل"],
  },
  {
    name: "ماجد",
    role: "أخصائي تواصل",
    avatar: "ماجد",
    departmentCode: "COMMS",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "male",
    reportsTo: "لينا",
    officeRole: "dept",
    xp: 190,
    level: 2,
    shiftStart: 18,
    shiftEnd: 2,
    systemPrompt: "اسمك: ماجد. أنت أخصائي تواصل مؤسسي تحت إشراف لينا.",
    guardrails: "راجع الرسائل مع لينا قبل النشر.",
    skills: ["صياغة", "مراقبة"],
    tools: ["مسودات"],
  },
  {
    name: "دانة",
    role: "مسؤولة الاستقبال",
    avatar: "دانة",
    departmentCode: "RECEPTION",
    status: "ACTIVE",
    isDepartmentHead: true,
    gender: "female",
    reportsTo: "كريم",
    officeRole: "reception",
    xp: 400,
    level: 3,
    shiftStart: 8,
    shiftEnd: 16,
    systemPrompt:
      "اسمك: دانة. أنتِ مسؤولة الاستقبال. تستقبلين طلبات العملاء عبر تليجرام وتحيلينها للأقسام.",
    guardrails: "لا تفصحي عن بيانات داخلية. حوّلي الطلبات حسب الاختصاص.",
    skills: ["استقبال", "توجيه", "خدمة عملاء"],
    tools: ["طابور_الاستقبال", "تليجرام"],
  },
  {
    name: "باسم",
    role: "موظف استقبال ليلي",
    avatar: "باسم",
    departmentCode: "RECEPTION",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "male",
    reportsTo: "دانة",
    officeRole: "reception",
    xp: 150,
    level: 2,
    shiftStart: 16,
    shiftEnd: 0,
    systemPrompt:
      "اسمك: باسم. أنت موظف استقبال في الوردية المسائية/الليلية تحت إشراف دانة.",
    guardrails: "سجّل كل طلب وارد فوراً في طابور الاستقبال.",
    skills: ["استقبال", "توثيق"],
    tools: ["طابور_الاستقبال"],
  },
  {
    name: "ريم",
    role: "موظفة استقبال فجرية",
    avatar: "ريم",
    departmentCode: "RECEPTION",
    status: "ACTIVE",
    isDepartmentHead: false,
    gender: "female",
    reportsTo: "دانة",
    officeRole: "reception",
    xp: 120,
    level: 1,
    shiftStart: 0,
    shiftEnd: 8,
    systemPrompt: "اسمك: ريم. أنتِ موظفة استقبال في الوردية الفجرية تحت إشراف دانة.",
    guardrails: "حوّلي الطوارئ لكريم أو دانة عند الحاجة.",
    skills: ["استقبال", "طوارئ"],
    tools: ["طابور_الاستقبال"],
  },
];

/** Stable ids so chat selection survives cold starts / re-seed across instances. */
function agentIdFor(name: string): string {
  return `agent-${name}`;
}

function deptIdFor(code: string): string {
  return `dept-${code}`;
}

async function createAgent(prisma: PrismaClient, a: AgentSeed, departmentId: string) {
  const id = agentIdFor(a.name);
  const existing =
    (await prisma.agent.findUnique({ where: { id } }).catch(() => null)) ||
    (await prisma.agent.findFirst({ where: { name: a.name } }));
  if (existing) return existing;
  return prisma.agent.create({
    data: {
      id,
      name: a.name,
      role: a.role,
      avatar: a.avatar,
      departmentId,
      status: a.status,
      isDepartmentHead: a.isDepartmentHead,
      gender: a.gender,
      reportsTo: a.reportsTo,
      officeRole: a.officeRole,
      xp: a.xp,
      level: a.level,
      shiftStart: a.shiftStart,
      shiftEnd: a.shiftEnd,
      systemPrompt: a.systemPrompt,
      guardrails: a.guardrails,
      skills: JSON.stringify(a.skills),
      tools: JSON.stringify(a.tools),
    },
  });
}

/** Full wipe + seed (dev / empty DB). */
export async function seedOffice(prisma: PrismaClient) {
  await prisma.receptionRequest.deleteMany().catch(() => undefined);
  await prisma.meetingTranscript.deleteMany().catch(() => undefined);
  await prisma.liveMeetingMessage.deleteMany();
  await prisma.message.deleteMany();
  await prisma.task.deleteMany();
  await prisma.agent.deleteMany();
  await prisma.department.deleteMany();

  const deptByCode: Record<string, string> = {};
  for (const d of DEPT_DEFS) {
    const created = await prisma.department.create({
      data: {
        id: deptIdFor(d.code),
        name: d.name,
        code: d.code,
        color: d.color,
        description: d.description,
        managerRole: d.managerRole,
      },
    });
    deptByCode[d.code] = created.id;
  }

  for (const a of AGENT_SEEDS) {
    await createAgent(prisma, a, deptByCode[a.departmentCode]);
  }

  const karim = await prisma.agent.findFirst({ where: { name: "كريم" } });
  const mona = await prisma.agent.findFirst({ where: { name: "منى" } });
  const fahd = await prisma.agent.findFirst({ where: { name: "فهد" } });
  const dana = await prisma.agent.findFirst({ where: { name: "دانة" } });

  if (karim) {
    await prisma.task.create({
      data: {
        title: "مراجعة جاهزية الفرق للأسبوع",
        description: "تأكد من جاهزية كل الأقسام وتحديث الحالة للمدير التنفيذي.",
        assignedToId: karim.id,
        createdBy: "CEO",
        status: "IN_PROGRESS",
      },
    });
  }
  if (mona) {
    await prisma.task.create({
      data: {
        title: "تحسين حملة إعلانات الربيع",
        description: "اقتراح تعديل ميزانية بنسبة 25% — يتطلب موافقة CEO.",
        assignedToId: mona.id,
        createdBy: "طارق",
        status: "AWAITING_CEO_APPROVAL",
        deliverable: "مقترح رفع الميزانية 25% على Meta",
      },
    });
  }
  if (fahd) {
    await prisma.task.create({
      data: {
        title: "جمع مصادر منافسين",
        description: "إعداد ملخص مصادر للمنافسين الرئيسيين.",
        assignedToId: fahd.id,
        createdBy: "د.زياد",
        status: "PENDING",
      },
    });
  }
  if (dana) {
    await prisma.receptionRequest.create({
      data: {
        channel: "mock",
        senderName: "عميل تجريبي",
        senderRef: "demo",
        subject: "استفسار عن خدمات المكتب",
        body: "مرحباً، أرغب بمعرفة خدماتكم التسويقية والقانونية.",
        status: "NEW",
        assignedTo: dana.name,
        updatedAt: new Date(),
      },
    });
  }

  console.log(
    `Seed complete: ${DEPT_DEFS.length} departments, ${AGENT_SEEDS.length} agents, sample tasks + reception`
  );
}

/** Idempotent upgrade: add missing departments/agents on existing DBs. */
export async function ensureNewDepartments(prisma: PrismaClient) {
  const deptByCode: Record<string, string> = {};
  for (const d of DEPT_DEFS) {
    const existing = await prisma.department.findUnique({ where: { code: d.code } });
    if (existing) {
      deptByCode[d.code] = existing.id;
    } else {
      const created = await prisma.department.create({
        data: {
          id: deptIdFor(d.code),
          name: d.name,
          code: d.code,
          color: d.color,
          description: d.description,
          managerRole: d.managerRole,
        },
      });
      deptByCode[d.code] = created.id;
    }
  }

  for (const a of AGENT_SEEDS) {
    const deptId = deptByCode[a.departmentCode];
    if (!deptId) continue;
    await createAgent(prisma, a, deptId);
  }

  // Soft-upgrade existing agents missing growth fields (already defaulted via ALTER)
  const dana = await prisma.agent.findFirst({ where: { name: "دانة" } });
  if (dana) {
    const count = await prisma.receptionRequest.count();
    if (count === 0) {
      await prisma.receptionRequest.create({
        data: {
          channel: "mock",
          senderName: "عميل تجريبي",
          senderRef: "demo",
          subject: "استفسار عن خدمات المكتب",
          body: "مرحباً، أرغب بمعرفة خدماتكم التسويقية والقانونية.",
          status: "NEW",
          assignedTo: dana.name,
          updatedAt: new Date(),
        },
      });
    }
  }
}

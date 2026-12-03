import { PrismaClient } from "@prisma/client";

export async function seedOffice(prisma: PrismaClient) {
  await prisma.liveMeetingMessage.deleteMany();
  await prisma.message.deleteMany();
  await prisma.task.deleteMany();
  await prisma.agent.deleteMany();
  await prisma.department.deleteMany();

  const execHr = await prisma.department.create({
    data: {
      name: "الإدارة العامة والموارد البشرية",
      code: "EXEC_HR",
      color: "#1e5a8a",
      description: "الإدارة العامة والموارد البشرية والتدريب",
      managerRole: "المدير العام",
    },
  });

  const marketing = await prisma.department.create({
    data: {
      name: "إدارة التسويق والعلاقات",
      code: "MARKETING",
      color: "#c45c26",
      description: "التسويق والإعلانات والعلاقات العامة",
      managerRole: "المدير التنفيذي للتسويق",
    },
  });

  const intel = await prisma.department.create({
    data: {
      name: "فريق التحليل وجمع المعلومات",
      code: "INTEL",
      color: "#2d6a4f",
      description: "تحليل البيانات وجمع المعلومات السوقية",
      managerRole: "رئيس التحليل",
    },
  });

  const creative = await prisma.department.create({
    data: {
      name: "فريق التصميم والمونتاج",
      code: "CREATIVE",
      color: "#7b2d8e",
      description: "التصميم الجرافيكي والمونتاج والفيديو",
      managerRole: "المدير الفني",
    },
  });

  const finance = await prisma.department.create({
    data: {
      name: "قسم الحسابات والمتابعة",
      code: "FINANCE",
      color: "#8b6914",
      description: "المحاسبة والمتابعة المالية",
      managerRole: "المدير المالي",
    },
  });

  await prisma.department.create({
    data: {
      name: "غرفة الاجتماعات والاستراحة",
      code: "SHARED",
      color: "#5c6b73",
      description: "مساحة مشتركة للاجتماعات والاستراحة",
      managerRole: null,
    },
  });

  const agents = [
    {
      name: "كريم",
      role: "المدير العام",
      avatar: "كريم",
      departmentId: execHr.id,
      status: "ACTIVE",
      isDepartmentHead: true,
      gender: "male",
      reportsTo: "CEO",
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
      departmentId: execHr.id,
      status: "ACTIVE",
      isDepartmentHead: false,
      gender: "female",
      reportsTo: "كريم",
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
      departmentId: execHr.id,
      status: "ACTIVE",
      isDepartmentHead: false,
      gender: "female",
      reportsTo: "ليلى",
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
      departmentId: marketing.id,
      status: "ACTIVE",
      isDepartmentHead: true,
      gender: "male",
      reportsTo: "CEO",
      systemPrompt:
        "اسمك: طارق. أنت CMO ورئيس إدارة التسويق والعلاقات. تشرف على الحملات والعلاقات العامة وفريق التصميم عبر آدم.",
      guardrails: "أي إنفاق إعلاني يتجاوز 500 دولار يحتاج موافقة CEO.",
      skills: ["تسويق", "حملات", "علاقات عامة"],
      tools: ["منصات_الإعلان", "تقارير_الأداء"],
    },
    {
      name: "منى",
      role: "أخصائية إعلانات",
      avatar: "منى",
      departmentId: marketing.id,
      status: "ACTIVE",
      isDepartmentHead: false,
      gender: "female",
      reportsTo: "طارق",
      systemPrompt:
        "اسمك: منى. أنتِ أخصائية إعلانات (Media Buyer). تديرين الميزانيات اليومية تحت إشراف طارق.",
      guardrails: "تغيير الميزانية بأكثر من ±20% يحتاج موافقة CEO.",
      skills: ["شراء إعلانات", "تحسين حملات"],
      tools: ["Meta_Ads", "Google_Ads"],
    },
    {
      name: "سارة",
      role: "أخصائية علاقات عامة",
      avatar: "سارة",
      departmentId: marketing.id,
      status: "ACTIVE",
      isDepartmentHead: false,
      gender: "female",
      reportsTo: "طارق",
      systemPrompt:
        "اسمك: سارة. أنتِ أخصائية علاقات عامة ومحتوى تسويقي تحت إشراف طارق.",
      guardrails: "لا تنشري بيانات مالية أو عقود دون موافقة طارق أو CEO.",
      skills: ["علاقات عامة", "محتوى", "تواصل"],
      tools: ["جدولة_المحتوى", "وسائل_التواصل"],
    },
    {
      name: "د.زياد",
      role: "رئيس التحليل وجمع المعلومات",
      avatar: "زياد",
      departmentId: intel.id,
      status: "ACTIVE",
      isDepartmentHead: true,
      gender: "male",
      reportsTo: "CEO",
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
      departmentId: intel.id,
      status: "ACTIVE",
      isDepartmentHead: false,
      gender: "female",
      reportsTo: "د.زياد",
      systemPrompt:
        "اسمك: رنا. أنتِ محللة بيانات في فريق التحليل تحت إشراف د.زياد.",
      guardrails: "لا تنشري تقارير خارجية دون مراجعة د.زياد.",
      skills: ["تحليل", "تصور بيانات"],
      tools: ["Excel", "BI"],
    },
    {
      name: "فهد",
      role: "باحث معلومات",
      avatar: "فهد",
      departmentId: intel.id,
      status: "ACTIVE",
      isDepartmentHead: false,
      gender: "male",
      reportsTo: "د.زياد",
      systemPrompt:
        "اسمك: فهد. أنت باحث معلومات تجمع المصادر الأولية لدعم التسويق والإنتاج.",
      guardrails: "تحقق من موثوقية المصادر قبل التسليم.",
      skills: ["بحث", "جمع معلومات"],
      tools: ["بحث_ويب", "أرشيف"],
    },
    {
      name: "آدم",
      role: "المدير الفني (Art Director)",
      avatar: "آدم",
      departmentId: creative.id,
      status: "ACTIVE",
      isDepartmentHead: true,
      gender: "male",
      reportsTo: "طارق",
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
      departmentId: creative.id,
      status: "PENDING_APPROVAL",
      isDepartmentHead: false,
      gender: "female",
      reportsTo: "آدم",
      systemPrompt:
        "اسمك: مريم. أنتِ مصممة جرافيك مرشحة للانضمام تحت إشراف آدم.",
      guardrails: "بانتظار موافقة التعيين والتدريب.",
      skills: ["تصميم", "هوية بصرية"],
      tools: ["Photoshop", "Illustrator"],
    },
    {
      name: "عمر",
      role: "مونتير فيديو وريلز",
      avatar: "عمر",
      departmentId: creative.id,
      status: "PENDING_APPROVAL",
      isDepartmentHead: false,
      gender: "male",
      reportsTo: "آدم",
      systemPrompt:
        "اسمك: عمر. أنت مونتير فيديو وريلز مرشح للانضمام تحت إشراف آدم.",
      guardrails: "بانتظار موافقة التعيين والتدريب.",
      skills: ["مونتاج", "ريلز"],
      tools: ["Premiere", "CapCut"],
    },
    {
      name: "هشام",
      role: "المدير المالي (CFO)",
      avatar: "هشام",
      departmentId: finance.id,
      status: "ACTIVE",
      isDepartmentHead: true,
      gender: "male",
      reportsTo: "CEO",
      systemPrompt:
        "اسمك: هشام. أنت المدير المالي (CFO) ورئيس قسم الحسابات والمتابعة.",
      guardrails: "ممنوع تنفيذ تحويلات بنكية. أي مصروف يحتاج توقيع CEO.",
      skills: ["محاسبة", "ميزانيات", "رقابة"],
      tools: ["دفتر_حسابات", "تقارير_مالية"],
    },
    {
      name: "سامي",
      role: "محاسب متابعات",
      avatar: "سامي",
      departmentId: finance.id,
      status: "ACTIVE",
      isDepartmentHead: false,
      gender: "male",
      reportsTo: "هشام",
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
      departmentId: finance.id,
      status: "ACTIVE",
      isDepartmentHead: false,
      gender: "female",
      reportsTo: "هشام",
      systemPrompt:
        "اسمك: ندى. أنتِ أخصائية متابعة مالية تساعدين هشام في التقارير والموافقات.",
      guardrails: "لا تصرفي مبالغ دون موافقة هشام وCEO عند اللزوم.",
      skills: ["متابعة مالية", "تقارير"],
      tools: ["لوحة_المتابعة"],
    },
  ];

  for (const a of agents) {
    await prisma.agent.create({
      data: {
        name: a.name,
        role: a.role,
        avatar: a.avatar,
        departmentId: a.departmentId,
        status: a.status,
        isDepartmentHead: a.isDepartmentHead,
        gender: a.gender,
        reportsTo: a.reportsTo,
        systemPrompt: a.systemPrompt,
        guardrails: a.guardrails,
        skills: JSON.stringify(a.skills),
        tools: JSON.stringify(a.tools),
      },
    });
  }

  const karim = await prisma.agent.findFirst({ where: { name: "كريم" } });
  const mona = await prisma.agent.findFirst({ where: { name: "منى" } });
  const fahd = await prisma.agent.findFirst({ where: { name: "فهد" } });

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

  console.log("Seed complete: 6 departments, 15 agents, sample tasks");
}

async function main() {
  const prisma = new PrismaClient();
  try {
    await seedOffice(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

// Only when run via `npm run db:seed`, not when imported by the Next server.
if (process.env.npm_lifecycle_event === "db:seed") {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

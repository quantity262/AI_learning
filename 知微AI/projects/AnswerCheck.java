import java.util.Map;

// 项目 04：用 JDK 17+ 运行。全部课程、证据和模型回答均为本地样例。
public class AnswerCheck {
    record Evidence(String course, int seats) {}
    record Reply(String course, String ref, Integer seats) {}
    enum Verdict { INVALID, UNSUPPORTED, CONFLICT, ACCEPT }

    static Verdict check(String requested, Reply reply, Map<String, Evidence> sources) {
        // 顺序：空值或范围错误，课程或来源不匹配，数量冲突，最后才接受。
        // BEGIN TODO
        if (reply == null || reply.course() == null || reply.course().isBlank()
                || reply.ref() == null || reply.ref().isBlank() || reply.seats() == null
                || reply.seats() < 0 || reply.seats() > 30) {
            return Verdict.INVALID;
        }
        Evidence source = sources.get(reply.ref());
        if (!reply.course().equals(requested) || source == null
                || !source.course().equals(requested)) {
            return Verdict.UNSUPPORTED;
        }
        return reply.seats() == source.seats() ? Verdict.ACCEPT : Verdict.CONFLICT;
        // END TODO
    }

    static void expect(Verdict actual, Verdict expected) {
        if (actual != expected) {
            throw new AssertionError("预期 " + expected + "，实际 " + actual);
        }
    }

    public static void main(String[] args) {
        var docs = Map.of("R1", new Evidence("A", 0), "R2", new Evidence("B", 3));
        expect(check("A", null, docs), Verdict.INVALID);
        expect(check("A", new Reply("A", "", 0), docs), Verdict.INVALID);
        expect(check("A", new Reply("A", "R1", null), docs), Verdict.INVALID);
        expect(check("B", new Reply("B", "R2", 31), docs), Verdict.INVALID);
        expect(check("A", new Reply("A", "R1", -1), docs), Verdict.INVALID);
        expect(check("B", new Reply("B", "R1", 0), docs), Verdict.UNSUPPORTED);
        expect(check("A", new Reply("B", "R2", 3), docs), Verdict.UNSUPPORTED);
        expect(check("B", new Reply("B", "R9", 3), docs), Verdict.UNSUPPORTED);
        expect(check("B", new Reply("B", "R2", 2), docs), Verdict.CONFLICT);
        expect(check("B", new Reply("B", "R2", 3), docs), Verdict.ACCEPT);
        expect(check("A", new Reply("A", "R1", 0), docs), Verdict.ACCEPT);
        System.out.println("PASS AnswerCheck");
    }
}

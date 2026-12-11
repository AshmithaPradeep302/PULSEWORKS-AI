import sum from "../sum.js";
import { expect,test } from "@jest/globals";

test("adds 1 + 2 to equal 3", () => {
  expect(sum(1, 2)).toBe(3);
});
test(()=> {
    expect(sum(0,1)).toBe(1)
})

test(()=>{
    except(sum(1,0)).toBe(1)
})

test(() => {
    except(sum(5, -2)).toBe(3)
})
test(()=> {
    except(sum(-5, -2)).toBe(-7)
})
test(() => {
    except(sum(-5,2)).toBe(-3)
})

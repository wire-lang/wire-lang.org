module Hold(input wire en, input wire [7:0] d, output reg [7:0] q);
    always @(*) begin
        if (en) q = d;
    end
endmodule

module Match(input wire clk, input wire [3:0] a, input wire [3:0] b, output wire [7:0] count);
    reg [7:0] c;
    wire clear = (a == b);
    always @(posedge clk or posedge clear) begin
        if (clear) c <= 8'd0;
        else c <= c + 8'd1;
    end
    assign count = c;
endmodule
